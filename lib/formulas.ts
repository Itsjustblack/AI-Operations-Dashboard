// How each department figure is worked out; mirrors calculate_*_metrics.js in the n8n workflow.
export type Formula = { metric: string; formula: string; note?: string };

export const FORMULAS: { title: string; dept: "sales" | "project_delivery" | "people_ops"; color: string; items: Formula[] }[] = [
  {
    title: "Sales",
    dept: "sales",
    color: "bg-sales",
    items: [
      { metric: "Revenue won", formula: "Sum of deal amounts on Closed Won deals", note: "A deal with no amount counts as 0." },
      { metric: "Pipeline value", formula: "Sum of deal amounts on Qualified + Proposal Sent deals" },
      { metric: "Win rate", formula: "Won deals ÷ (Won deals + Lost deals)", note: "Shows n/a when no deal closed in the period." },
      { metric: "Total leads", formula: "Number of leads dated inside the period" },
      { metric: "Closed won deals", formula: "Number of leads with status Closed Won" },
      { metric: "Closed lost deals", formula: "Number of leads with status Closed Lost" },
      { metric: "Marketing spend", formula: "Sum of (Month's spend × Days of that month in the period ÷ Days in that month)", note: "Example: a period covering 15 of June's 30 days counts half of June's spend." },
      { metric: "Cost per lead", formula: "Marketing spend ÷ Total leads" },
    ],
  },
  {
    title: "Project Delivery",
    dept: "project_delivery",
    color: "bg-projects",
    items: [
      { metric: "Active projects", formula: "In Progress projects + Blocked projects", note: "Uses each project's status today, since there is no status history." },
      { metric: "Completed projects", formula: "Projects with status Completed and a completed date inside the period" },
      { metric: "Blocked projects", formula: "Projects with status Blocked" },
      { metric: "On-time completion rate", formula: "Projects completed on or before their due date ÷ Completed projects with a due date" },
      { metric: "Average delay", formula: "Total days late ÷ Number of late projects", note: "Days late = completed date − due date. Only late projects count." },
      { metric: "Budget variance", formula: "Sum of (Actual cost − Budgeted cost) for completed projects", note: "Above 0 means over budget. Projects missing either cost are left out." },
      { metric: "Over-budget projects", formula: "Completed projects where Actual cost > Budgeted cost" },
    ],
  },
  {
    title: "People Ops",
    dept: "people_ops",
    color: "bg-people",
    items: [
      { metric: "Active headcount", formula: "People who started on or before the last day and had not left by it" },
      { metric: "New hires", formula: "People whose start date is inside the period" },
      { metric: "Exits", formula: "People whose exit date is inside the period" },
      { metric: "Attrition rate", formula: "Exits ÷ Headcount on the first day", note: "Headcount on the first day = people who started before the period and were still there on its first day." },
      { metric: "Applications", formula: "People whose application date is inside the period" },
      { metric: "Offers accepted", formula: "People whose offer accepted date is inside the period" },
      { metric: "Time to hire", formula: "Average of (Start date − Application date) for new hires in the period" },
      { metric: "Offer acceptance time", formula: "Average of (Offer accepted date − Application date) for offers accepted in the period" },
    ],
  },
];
