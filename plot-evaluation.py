import json
import matplotlib.pyplot as plt
from pathlib import Path

# Load the frozen evaluation results
with open("evaluation-results.json", encoding="utf-8") as file:
    metrics = json.load(file)["metrics"]

# Academic constraint metrics
compliance = {
    "Valid plan rate": metrics["validPlanRate"],
    "Credit limit": metrics["creditLimitCompliance"],
    "Eligibility": metrics["eligibilityCompliance"],
    "Open-seat constraint": metrics["openSeatCompliance"],
    "Prerequisites": metrics["prerequisiteCompliance"]
}

# Historical recommendation relevance
relevance = {
    "Precision@3": metrics["precisionAt3"],
    "Recall@3": metrics["recallAt3"],
    "Historical overlap": metrics["historicalSelectionOverlap"],
    "Passed-course overlap": metrics["passedFutureCourseOverlap"]
}

fig, axes = plt.subplots(1, 2, figsize=(15, 6))

def draw_chart(ax, data, color, title):
    bars = ax.barh(
        list(data.keys()),
        list(data.values()),
        color=color
    )

    ax.set_xlim(0, 115)
    ax.set_xticks([0, 25, 50, 75, 100])
    ax.set_xlabel("Percentage (%)")
    ax.set_title(title, fontweight="bold")
    ax.invert_yaxis()
    ax.set_axisbelow(True)
    ax.grid(axis="x", alpha=0.2)

    for bar, value in zip(bars, data.values()):
        ax.text(
            value + 1.5,
            bar.get_y() + bar.get_height() / 2,
            f"{value:.2f}%",
            va="center"
        )

    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)

draw_chart(
    axes[0],
    compliance,
    "#228B65",
    "Academic Constraint Compliance"
)

draw_chart(
    axes[1],
    relevance,
    "#3978BC",
    "Historical Recommendation Relevance"
)

fig.suptitle(
    "UDPA — AI Planning Evaluation",
    fontsize=18,
    fontweight="bold"
)

fig.text(
    0.5,
    0.87,
    f'{metrics["totalTests"]} test scenarios | '
    f'{metrics["totalRecommendations"]} recommendations | '
    f'{metrics["averageLatencyMs"]:,.0f} ms mean latency | '
    f'${metrics["estimatedCostPer100RequestsUsd"]:.3f} per 100 requests',
    ha="center",
    fontsize=11
)

fig.text(
    0.5,
    0.03,
    "DORIS Student 150 | Retrospective evaluation | "
    "Historical relevance is not prediction accuracy.",
    ha="center",
    fontsize=10,
    color="#666666"
)

plt.tight_layout(rect=[0.02, 0.08, 0.98, 0.83])

Path("docs").mkdir(exist_ok=True)

plt.savefig(
    "docs/udpa_evaluation_metrics.png",
    dpi=200,
    bbox_inches="tight"
)

plt.close()

print("Updated docs/udpa_evaluation_metrics.png")

# Generate frontend data from the frozen evaluation

data = json.loads(
    Path("evaluation-results.json").read_text(encoding="utf-8")
)

fields = [
    "id",
    "interest",
    "maxCredits",
    "openOnly",
    "codes",
    "credits",
    "valid",
    "nonemptyValid",
    "precisionAt3",
    "recallAt3",
    "latencyMs"
]

public_data = {
    "metrics": data["metrics"],
    "results": [
        {key: row[key] for key in fields}
        for row in data["results"]
    ]
}

Path("public/evaluation-data.js").write_text(
    "export const evaluationData = "
    + json.dumps(public_data, indent=2)
    + ";\n",
    encoding="utf-8"
)

print("Updated public/evaluation-data.js")