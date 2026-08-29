/** Plain-language definitions surfaced as tooltips throughout the app. */
export const GLOSSARY: Record<string, string> = {
  "Inherent risk":
    "The risk level before the effect of controls is credited — how exposed the use case would be on its own.",
  "Residual risk":
    "The risk level that remains after existing controls are taken into account. In this tool it starts equal to inherent risk and can be adjusted with a written justification.",
  "Risk treatment":
    "The decision about what to do with a risk: Accept it, Mitigate it with controls, Avoid the activity, or Transfer/Share it (for example through contract terms or insurance).",
  Govern:
    "NIST AI RMF function covering ownership, accountability, policy, and the approval expectations that surround AI use.",
  Map: "NIST AI RMF function covering documentation of context: what the system does, who it affects, what data it uses, and what could go wrong.",
  Measure:
    "NIST AI RMF function covering assessment and testing of identified risks so they can be compared and prioritised.",
  Manage:
    "NIST AI RMF function covering treatment decisions, control assignment, remediation tracking, and periodic review.",
  "Data sensitivity":
    "The highest classification of information the system touches: Public, Internal, Confidential, or Restricted.",
  "Human oversight":
    "Whether a qualified person reviews important output before it is acted on, and whether they can override or stop the system.",
  "Disparate impact":
    "An outcome pattern where a neutral-seeming process produces materially different results for a protected group.",
  "Deployment type":
    "Whether the system is used only inside the organization, faces customers directly, or both.",
  Likelihood: "How probable it is that the risk occurs, rated 1 (rare) to 5 (almost certain).",
  Impact: "How severe the consequence would be if the risk occurs, rated 1 (negligible) to 5 (severe).",
  "Approved with Conditions":
    "The use case may operate, but only while specific documented conditions are met. Conditions have owners and due dates.",
  "Review interval":
    "How often the use case is reassessed. Higher-risk systems are reviewed more often.",
  "Shadow AI":
    "AI tools used for business work without going through approval, so their risk is unmanaged and often invisible.",
  "Control": "A practice, setting, or process put in place to reduce the likelihood or impact of a risk.",
};
