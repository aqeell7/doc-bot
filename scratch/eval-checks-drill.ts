// Hand test for the eval code checks. No API, no database.
import { citesSource, citedNumbers, isRefusal, missingFacts } from "../src/evals/checks";

const REFUSAL = "I don't know based on the documents.";
console.log("1", missingFacts("Refunds within 14 days [1].", [["14"]]));                       // []
console.log("2", missingFacts("Within two weeks.", [["14"], ["refund"]]));                      // ["14","refund"]
console.log("3", missingFacts("SSO is on TEAM only", [["team"]]));                               // [] (any case)
console.log("4", isRefusal("I don't know based on the documents.", REFUSAL));                    // true
console.log("5", isRefusal("Paris is the capital.", REFUSAL));                                   // false
console.log("6", citedNumbers("a [2] b [2] c [9] d [1]", 5));                                    // [2,1] (9 is not real)
console.log("7", citesSource("Team only [2].", ["handbook.md", "admin.pdf"], "admin.pdf"));      // true
console.log("8", citesSource("Team only [1].", ["handbook.md", "admin.pdf"], "admin.pdf"));      // false
console.log("9", missingFacts("anything", undefined));                                           // [] (no facts asked)
