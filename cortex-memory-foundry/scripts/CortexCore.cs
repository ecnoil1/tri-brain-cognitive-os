using System;
using System.Collections;
using System.Collections.Generic;
using System.IO;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Web.Script.Serialization;

namespace CortexFoundry
{
    public static class CortexCore
    {
        private static JavaScriptSerializer CreateSerializer()
        {
            var ser = new JavaScriptSerializer();
            ser.MaxJsonLength = int.MaxValue;
            ser.RecursionLimit = 256;
            return ser;
        }

        public static Dictionary<string, object> ParseJsonObject(string json)
        {
            if (string.IsNullOrWhiteSpace(json)) return null;
            var ser = CreateSerializer();
            return ser.Deserialize<Dictionary<string, object>>(json);
        }

        public static object ParseJsonAny(string json)
        {
            if (string.IsNullOrWhiteSpace(json)) return null;
            var ser = CreateSerializer();
            return ser.DeserializeObject(json);
        }

        public static string ToJsonLine(object obj)
        {
            var ser = CreateSerializer();
            return ser.Serialize(obj);
        }

        public static string ComputeSha256(string text)
        {
            using (var sha = SHA256.Create())
            {
                var bytes = Encoding.UTF8.GetBytes(text ?? "");
                var hash = sha.ComputeHash(bytes);
                var sb = new StringBuilder(hash.Length * 2);
                foreach (byte b in hash) sb.Append(b.ToString("x2"));
                return "sha256-" + sb.ToString().Substring(0, 24);
            }
        }

        public static string ExtractUserRequest(string raw)
        {
            if (string.IsNullOrEmpty(raw)) return "";
            var m = Regex.Match(raw, @"<USER_REQUEST>\s*([\s\S]*?)\s*</USER_REQUEST>", RegexOptions.IgnoreCase);
            if (m.Success)
            {
                return m.Groups[1].Value.Trim();
            }
            // Strip metadata blocks if present without USER_REQUEST wrapper
            string cleaned = Regex.Replace(raw, @"<ADDITIONAL_METADATA>[\s\S]*?</ADDITIONAL_METADATA>", "");
            cleaned = Regex.Replace(cleaned, @"<USER_SETTINGS_CHANGE>[\s\S]*?</USER_SETTINGS_CHANGE>", "");
            cleaned = Regex.Replace(cleaned, @"<SYSTEM_MESSAGE>[\s\S]*?</SYSTEM_MESSAGE>", "");
            return cleaned.Trim();
        }

        private static bool IsCjk(char c)
        {
            return (c >= 0x4E00 && c <= 0x9FFF) || (c >= 0x3400 && c <= 0x4DBF);
        }

        /// <summary>
        /// Hybrid CJK Bigram + Unigram + Latin/Math Identifier Tokenizer.
        /// Enables high-recall, zero-dependency retrieval over mixed Chinese, English, code, and LaTeX terms.
        /// </summary>
        public static List<string> Tokenize(string text)
        {
            var tokens = new List<string>();
            if (string.IsNullOrWhiteSpace(text)) return tokens;

            string lower = text.ToLowerInvariant();
            int n = lower.Length;

            // 1. Extract ASCII/Latin words & hyphenated technical identifiers
            var wordMatches = Regex.Matches(lower, @"[a-z0-9_]+(?:-[a-z0-9_]+)*");
            foreach (Match m in wordMatches)
            {
                string w = m.Value;
                if (w.Length >= 2 || (w.Length == 1 && char.IsLetterOrDigit(w[0])))
                {
                    tokens.Add(w);
                    if (w.Contains("-"))
                    {
                        foreach (var sub in w.Split('-'))
                        {
                            if (sub.Length >= 2) tokens.Add(sub);
                        }
                    }
                }
            }

            // 2. Extract contiguous CJK runs -> overlapping bigrams + unigrams
            int i = 0;
            while (i < n)
            {
                if (IsCjk(lower[i]))
                {
                    int start = i;
                    while (i < n && IsCjk(lower[i])) i++;
                    int len = i - start;
                    for (int k = start; k < i; k++)
                    {
                        tokens.Add(lower[k].ToString());
                        if (k + 1 < i)
                        {
                            tokens.Add(lower.Substring(k, 2));
                        }
                    }
                    if (len >= 3)
                    {
                        for (int k = start; k + 2 < i; k++)
                        {
                            tokens.Add(lower.Substring(k, 3));
                        }
                    }
                }
                else
                {
                    i++;
                }
            }

            return tokens;
        }

        /// <summary>
        /// Okapi BM25 + Field Boost + Importance Weighting over JSONL Memory Documents.
        /// </summary>
        public static List<Dictionary<string, object>> SearchDocuments(
            string query,
            List<Dictionary<string, object>> docs,
            int topK)
        {
            var qTokens = Tokenize(query);
            var results = new List<Dictionary<string, object>>();
            if (docs == null || docs.Count == 0) return results;

            if (qTokens.Count == 0)
            {
                for (int idx = 0; idx < Math.Min(topK, docs.Count); idx++)
                {
                    var copy = new Dictionary<string, object>(docs[idx]);
                    copy["_score"] = 1.0;
                    results.Add(copy);
                }
                return results;
            }

            int N = docs.Count;
            var docTokenMaps = new List<Dictionary<string, double>>(N);
            var docLengths = new double[N];
            var df = new Dictionary<string, int>();
            double totalLen = 0;

            for (int d = 0; d < N; d++)
            {
                var doc = docs[d];
                string highField = GetStr(doc, "title") + " " + GetStr(doc, "topic") + " " + JoinArray(doc, "tags");
                string bodyField = GetStr(doc, "claim") + " " + GetStr(doc, "summary") + " " +
                                   GetStr(doc, "procedure") + " " + GetStr(doc, "atomic_proposition") + " " +
                                   GetStr(doc, "user_prompt") + " " + GetStr(doc, "assistant_response");

                var tf = new Dictionary<string, double>();
                var seen = new HashSet<string>();

                foreach (var tok in Tokenize(highField))
                {
                    double weight = tok.Length >= 2 ? 2.6 : 0.8;
                    tf[tok] = (tf.ContainsKey(tok) ? tf[tok] : 0.0) + weight;
                    seen.Add(tok);
                    docLengths[d] += weight;
                }
                foreach (var tok in Tokenize(bodyField))
                {
                    double weight = tok.Length >= 2 ? 1.0 : 0.35;
                    tf[tok] = (tf.ContainsKey(tok) ? tf[tok] : 0.0) + weight;
                    seen.Add(tok);
                    docLengths[d] += weight;
                }

                foreach (var ut in seen)
                {
                    df[ut] = (df.ContainsKey(ut) ? df[ut] : 0) + 1;
                }

                docTokenMaps.Add(tf);
                totalLen += Math.Max(1.0, docLengths[d]);
            }

            double avgDl = Math.Max(1.0, totalLen / N);
            double k1 = 1.5;
            double b = 0.75;

            var scored = new List<KeyValuePair<int, double>>();
            var uniqueQuery = new HashSet<string>(qTokens);

            for (int d = 0; d < N; d++)
            {
                double score = 0.0;
                var tf = docTokenMaps[d];
                double dl = Math.Max(1.0, docLengths[d]);

                foreach (var qt in uniqueQuery)
                {
                    if (!tf.ContainsKey(qt)) continue;
                    double f = tf[qt];
                    int nq = df.ContainsKey(qt) ? df[qt] : 0;
                    double idf = Math.Log(1.0 + (N - nq + 0.5) / (nq + 0.5));
                    double num = f * (k1 + 1.0);
                    double den = f + k1 * (1.0 - b + b * (dl / avgDl));
                    double lenMultiplier = qt.Length >= 3 ? 1.4 : (qt.Length == 2 ? 1.15 : 0.45);
                    score += idf * (num / den) * lenMultiplier;
                }

                if (score > 0.01)
                {
                    // Boost by importance (1..5) if present
                    double imp = GetDouble(docs[d], "importance", 3.0);
                    score *= (1.0 + 0.06 * imp);
                    scored.Add(new KeyValuePair<int, double>(d, score));
                }
            }

            scored.Sort((a, c) => c.Value.CompareTo(a.Value));
            int limit = Math.Min(topK, scored.Count);
            for (int r = 0; r < limit; r++)
            {
                var copy = new Dictionary<string, object>(docs[scored[r].Key]);
                copy["_score"] = Math.Round(scored[r].Value, 4);
                results.Add(copy);
            }

            return results;
        }

        private static string GetStr(Dictionary<string, object> d, string key)
        {
            if (d != null && d.ContainsKey(key) && d[key] != null) return d[key].ToString();
            return "";
        }

        private static double GetDouble(Dictionary<string, object> d, string key, double defVal)
        {
            if (d != null && d.ContainsKey(key) && d[key] != null)
            {
                double v;
                if (double.TryParse(d[key].ToString(), out v)) return v;
            }
            return defVal;
        }

        private static string JoinArray(Dictionary<string, object> d, string key)
        {
            if (d == null || !d.ContainsKey(key) || d[key] == null) return "";
            var enumerable = d[key] as IEnumerable;
            if (enumerable == null || d[key] is string) return d[key].ToString();
            var sb = new StringBuilder();
            foreach (var item in enumerable)
            {
                if (item != null) sb.Append(item.ToString()).Append(" ");
            }
            return sb.ToString();
        }
    }
}
