using System;
using System.Collections;
using System.Collections.Generic;
using System.Text.RegularExpressions;
using System.Web.Script.Serialization;

namespace NexusFoundry
{
    public static class NexusMath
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
            return CreateSerializer().Deserialize<Dictionary<string, object>>(json);
        }

        public static double Clamp(double v, double lo, double hi)
        {
            return v < lo ? lo : (v > hi ? hi : v);
        }

        /// <summary>
        /// Exact Brier Score for binary outcome y in {0, 1} and probability p in [0, 1].
        /// BS = (p - y)^2. Lower is better (0.00 = oracle, 0.25 = coin-flip).
        /// </summary>
        public static double ComputeBrier(double p, int outcome)
        {
            double pc = Clamp(p, 0.0, 1.0);
            double y = outcome > 0 ? 1.0 : 0.0;
            double diff = pc - y;
            return Math.Round(diff * diff, 4);
        }

        /// <summary>
        /// Information-theoretic Surprise (Log-Loss in bits): -log2(P(observed outcome)).
        /// </summary>
        public static double ComputeSurpriseBits(double p, int outcome)
        {
            double pc = Clamp(p, 0.001, 0.999);
            double pObs = outcome > 0 ? pc : (1.0 - pc);
            return Math.Round(-Math.Log(pObs, 2.0), 4);
        }

        /// <summary>
        /// Geometric mean quality gate for DMN hypotheses: collapses if any pillar (novelty, rigor, falsifiability) is weak.
        /// </summary>
        public static double ComputeDmnCompositeScore(double novelty, double rigor, double falsifiability)
        {
            double a = Clamp(novelty, 0.01, 10.0);
            double b = Clamp(rigor, 0.01, 10.0);
            double c = Clamp(falsifiability, 0.01, 10.0);
            return Math.Round(Math.Pow(a * b * c, 1.0 / 3.0), 2);
        }

        /// <summary>
        /// Computes complete Calibration Statistics: Mean Brier, Mean Surprise, ECE, Overconfidence Bias, and 5 Calibration Bins.
        /// </summary>
        public static Dictionary<string, object> ComputeCalibrationReport(List<Dictionary<string, object>> predictions)
        {
            int total = predictions != null ? predictions.Count : 0;
            int resolved = 0;
            int openCount = 0;
            int highSurpriseCount = 0;
            double sumBrier = 0.0;
            double sumSurprise = 0.0;
            double sumSignedBias = 0.0;

            // 5 uniform probability bins: [0,0.2), [0.2,0.4), [0.4,0.6), [0.6,0.8), [0.8,1.0]
            string[] labels = new[] { "0-20%", "20-40%", "40-60%", "60-80%", "80-100%" };
            double[] mids = new[] { 0.1, 0.3, 0.5, 0.7, 0.9 };
            int[] binCounts = new int[5];
            double[] binSumP = new double[5];
            double[] binSumY = new double[5];

            if (predictions != null)
            {
                foreach (var pred in predictions)
                {
                    if (pred == null) continue;
                    bool hasOutcome = pred.ContainsKey("outcome") && pred["outcome"] != null && pred["outcome"].ToString() != "";
                    if (!hasOutcome)
                    {
                        openCount++;
                        continue;
                    }

                    double p = GetDouble(pred, "probability", 0.5);
                    int y = GetDouble(pred, "outcome", 0.0) >= 0.5 ? 1 : 0;
                    double bs = ComputeBrier(p, y);
                    double surp = ComputeSurpriseBits(p, y);

                    resolved++;
                    sumBrier += bs;
                    sumSurprise += surp;
                    sumSignedBias += (p - y);
                    if (surp >= 2.0) highSurpriseCount++;

                    int bIdx = (int)Math.Floor(Clamp(p, 0.0, 0.9999) * 5.0);
                    binCounts[bIdx]++;
                    binSumP[bIdx] += p;
                    binSumY[bIdx] += y;
                }
            }

            double meanBrier = resolved > 0 ? Math.Round(sumBrier / resolved, 4) : 0.0;
            double meanSurprise = resolved > 0 ? Math.Round(sumSurprise / resolved, 3) : 0.0;
            double bias = resolved > 0 ? Math.Round(sumSignedBias / resolved, 4) : 0.0;

            double ece = 0.0;
            var binsOut = new List<Dictionary<string, object>>();
            for (int i = 0; i < 5; i++)
            {
                double avgP = binCounts[i] > 0 ? binSumP[i] / binCounts[i] : mids[i];
                double actRate = binCounts[i] > 0 ? binSumY[i] / binCounts[i] : -1.0;
                if (binCounts[i] > 0 && resolved > 0)
                {
                    ece += ((double)binCounts[i] / resolved) * Math.Abs(actRate - avgP);
                }
                binsOut.Add(new Dictionary<string, object>
                {
                    { "label", labels[i] },
                    { "mid", mids[i] },
                    { "count", binCounts[i] },
                    { "avg_pred", Math.Round(avgP, 3) },
                    { "actual_rate", actRate >= 0 ? Math.Round(actRate, 3) : (object)null }
                });
            }

            string verdict = "Calibrated";
            if (resolved == 0) verdict = "Insufficient Data";
            else if (bias > 0.08) verdict = "Overconfident";
            else if (bias < -0.08) verdict = "Underconfident";

            return new Dictionary<string, object>
            {
                { "total_predictions", total },
                { "resolved_count", resolved },
                { "open_count", openCount },
                { "mean_brier", meanBrier },
                { "mean_surprise_bits", meanSurprise },
                { "ece", Math.Round(ece, 4) },
                { "overconfidence_bias", bias },
                { "high_surprise_misses", highSurpriseCount },
                { "calibration_verdict", verdict },
                { "bins", binsOut }
            };
        }

        private static bool IsCjk(char c)
        {
            return (c >= 0x4E00 && c <= 0x9FFF) || (c >= 0x3400 && c <= 0x4DBF);
        }

        private static HashSet<string> BigramSet(string text)
        {
            var set = new HashSet<string>();
            if (string.IsNullOrWhiteSpace(text)) return set;
            string s = text.ToLowerInvariant();
            foreach (Match m in Regex.Matches(s, @"[a-z0-9_]{2,}"))
            {
                set.Add(m.Value);
            }
            int i = 0;
            while (i < s.Length)
            {
                if (IsCjk(s[i]))
                {
                    int start = i;
                    while (i < s.Length && IsCjk(s[i])) i++;
                    for (int k = start; k + 1 < i; k++)
                    {
                        set.Add(s.Substring(k, 2));
                    }
                }
                else i++;
            }
            return set;
        }

        /// <summary>
        /// DMN Structural Distance Miner:
        /// Deliberately discovers pairs with HIGH lexical distance across DIFFERENT domains to fuel remote analogies.
        /// </summary>
        public static List<Dictionary<string, object>> MineDmnCollisionPairs(
            List<Dictionary<string, object>> concepts,
            int topN)
        {
            var outPairs = new List<Dictionary<string, object>>();
            if (concepts == null || concepts.Count < 2) return outPairs;

            int n = concepts.Count;
            var tokenSets = new List<HashSet<string>>(n);
            for (int i = 0; i < n; i++)
            {
                string txt = GetStr(concepts[i], "title") + " " + GetStr(concepts[i], "summary") + " " + GetStr(concepts[i], "domain");
                tokenSets.Add(BigramSet(txt));
            }

            string[] bridges = new[]
            {
                "A1: Space Transform & Invariant Axis",
                "A2: Flux Conservation & Gradient Diffusion",
                "A3: Phase Space Stability & Damping",
                "A4: Bayesian Base-Rate & KL Information Gain",
                "A5: Constrained Tangency & Shadow Price",
                "A6: Stock-Flow Delay Instability (K*tau > pi/2)",
                "A7: Distributed Quorum & Fault Injection",
                "A8: Axiom Dependency Collapse DAG"
            };

            var candidates = new List<Dictionary<string, object>>();
            for (int i = 0; i < n; i++)
            {
                string domA = GetStr(concepts[i], "domain");
                for (int j = i + 1; j < n; j++)
                {
                    string domB = GetStr(concepts[j], "domain");
                    if (domA == domB && domA != "") continue;

                    var setA = tokenSets[i];
                    var setB = tokenSets[j];
                    int inter = 0;
                    foreach (var t in setA) { if (setB.Contains(t)) inter++; }
                    int uni = setA.Count + setB.Count - inter;
                    double jaccardSim = uni > 0 ? (double)inter / uni : 0.0;
                    double lexicalDist = Math.Round(1.0 - jaccardSim, 4);

                    if (lexicalDist >= 0.70)
                    {
                        uint h1 = unchecked((uint)GetStr(concepts[i], "id").GetHashCode());
                        uint h2 = unchecked((uint)GetStr(concepts[j], "id").GetHashCode());
                        int bridgeIdx = (int)((h1 ^ h2) % (uint)bridges.Length);
                        candidates.Add(new Dictionary<string, object>
                        {
                            { "concept_a_id", GetStr(concepts[i], "id") },
                            { "concept_a_title", GetStr(concepts[i], "title") },
                            { "concept_a_domain", domA },
                            { "concept_b_id", GetStr(concepts[j], "id") },
                            { "concept_b_title", GetStr(concepts[j], "title") },
                            { "concept_b_domain", domB },
                            { "lexical_distance", lexicalDist },
                            { "suggested_bridge", bridges[bridgeIdx] }
                        });
                    }
                }
            }

            candidates.Sort((a, b) => GetDouble(b, "lexical_distance", 0).CompareTo(GetDouble(a, "lexical_distance", 0)));
            int limit = Math.Min(topN, candidates.Count);
            for (int k = 0; k < limit; k++) outPairs.Add(candidates[k]);
            return outPairs;
        }

        private static string GetStr(Dictionary<string, object> d, string key)
        {
            return (d != null && d.ContainsKey(key) && d[key] != null) ? d[key].ToString() : "";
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
    }
}
