export const SUPPORT_EMAIL = "support@wildscape.ai";

export const HELP_GUIDES = [
  {
    title: "Your first shot",
    description: "Prompting, references and settings.",
    href: "/create/video",
  },
  {
    title: "Billing & generations",
    description: "How costs are calculated and when they are charged.",
    href: "/pricing",
  },
  {
    title: "Models & resolution",
    description: "Pick the right model for images, motion and products.",
    href: "/explore",
  },
];

export const HELP_QUESTIONS = [
  {
    question: "How does billing work?",
    answer:
      "You pay in US dollars from one balance used across every image and video model. The price is shown in the composer before you generate.",
  },
  {
    question: "How do top-ups work?",
    answer:
      "Choose any amount from $5 to $10,000 and pay once. The top-up is added to your USD balance, which never expires and works across every model. There is no subscription or recurring charge. A processing fee and any applicable tax are shown at checkout before you pay.",
  },
  {
    question: "Can I keep an unused balance?",
    answer: "Yes. Your balance never expires and there is no subscription.",
  },
  {
    question: "Who calculates tax and provides receipts?",
    answer:
      "Paddle is our merchant of record and handles payment, tax and invoices. Applicable tax is calculated at checkout based on your billing location and added to the total. Paddle provides the receipt or invoice for each completed payment.",
  },
  {
    question: "Why is there a payment processing fee?",
    answer:
      "Each top-up includes a separate processing fee that covers the cost of collecting the payment. It is shown on its own line at checkout alongside any tax. Only the top-up amount is added to your balance; the fee and tax are not credited.",
  },
  {
    question: "Which payment methods can I use?",
    answer:
      "Checkout supports cards, Apple Pay and Google Pay through Paddle. Payment details are entered in Paddle's secure checkout and never reach our servers.",
  },
  {
    question: "When is my balance charged for a generation?",
    answer:
      "When a generation starts, its price is held from your available balance. The hold is captured only if the generation succeeds, and is released automatically if it fails, so you are not charged for a failed run.",
  },
  {
    question: "What if a payment fails or I need a refund?",
    answer:
      "A failed payment is not credited to your balance. If you were charged but your balance did not update, contact support with your payment receipt and we can trace it. Unused balance refunds are handled under our Terms of Service; email billing@wildscape.ai.",
  },
  {
    question: "What sizes can I generate?",
    answer:
      "Video generates in up to six aspect ratios at 720p or 1080p. Images generate up to 4 megapixels. The exact options depend on the model you pick.",
  },
  {
    question: "How do I edit a frame?",
    answer:
      "Open the studio, choose Edit Video, and add the clip from your assets. The model keeps the source and writes a new cut.",
  },
  {
    question: "Do you train on my work?",
    answer:
      "No. Your prompts and outputs are private by default and are never used to train models without explicit opt-in.",
  },
];

export const HELP_COPY = {
  title: "Help center",
  description: "Short answers, working examples and a real person when you need one.",
  contactSupport: "Contact support",
  commonQuestions: "Common questions",
  stuckTitle: "Need more help?",
  stuckDescription:
    "Send us a prompt, a generation ID or a screen recording. A real person from the studio replies within one working day.",
  hours: "Mon–Fri · 09:00–18:00 CET",
  status: "Online",
};
