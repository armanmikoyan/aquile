export const SUPPORT_EMAIL = "support@aquile.ai";

export const HELP_GUIDES = [
  {
    title: "Your first shot",
    description: "Prompting, references and settings.",
    href: "/create/video",
  },
  {
    title: "Use favorites as references",
    description: "Click the heart in Explore. In Studio, choose Add, then Favorites to select your reference.",
    href: "/explore",
  },
  {
    title: "Billing & generations",
    description: "How costs are calculated and when they are charged.",
    href: "/pricing",
  },
];

export const HELP_TOPICS = [
  {
    title: "Getting started",
    link: "Open Studio",
    href: "/create/video",
    items: [
      {
        question: "How do I make my first video?",
        answer:
          "In Video Studio, choose Create Video. Describe the subject, what moves and how the camera follows it. Try “A fox crosses a snowy field as the camera slowly pulls back.” Choose a duration and check the price on Generate video before you click.",
      },
      {
        question: "How do I animate a photo?",
        answer:
          "Choose Image to Video and add your photo under First frame. The prompt is optional. To guide the motion, describe what changes, for example “The curtains sway gently while the camera stays still.”",
      },
      {
        question: "How do I edit a video?",
        answer:
          "Choose Edit Video and add a clip under Source video. Describe what to change and what to keep. For example, “Change daylight to dusk and keep the original camera movement.” You’ll get a new clip and keep the original.",
      },
      {
        question: "How do I choose a size and aspect ratio?",
        answer:
          "Use 9:16 for vertical phone videos, 16:9 for widescreen or 1:1 for a square post. Aspect ratio sets the shape. Resolution sets the pixel dimensions. Available sizes depend on the model.",
      },
    ],
  },
  {
    title: "Assets and generations",
    link: "View assets",
    href: "/assets",
    items: [
      {
        question: "How do I use a favorite as a reference?",
        answer:
          "Click the heart on an image or video in Explore to save it. In Studio, choose a task that accepts that type of media. Under the reference you need, select Add, open Favorites and choose the saved item. On mobile, open Studio settings first.",
      },
      {
        question: "How do I upload a reference?",
        answer:
          "Open Assets and drop an image, video or audio file into the upload box. Each file can be up to 50 MB. In Studio, choose Add under the reference you need and select your file from Uploaded.",
      },
      {
        question: "How do I mention images in a prompt?",
        answer:
          "Attach the images in Studio, then type @ in the prompt and choose an attached image. For example, “Use the subject from @Image 1 and the lighting from @Image 2.”",
      },
      {
        question: "Where are my generations?",
        answer:
          "Open the Studio you used and select My generations. Choose a result to download it or select Reuse settings to start another version.",
      },
      {
        question: "Do you train on my work?",
        answer:
          "No. Your prompts and outputs are private by default and are never used to train models without explicit opt-in.",
      },
    ],
  },
  {
    title: "Billing and payments",
    link: "View pricing",
    href: "/pricing",
    items: [
      {
        question: "How does billing work?",
        answer:
          "You pay in US dollars from one balance used across image, video and audio models. The price is shown in the composer before you generate.",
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
          "Each top-up includes a separate processing fee that covers the cost of collecting the payment. It is shown on its own line at checkout alongside any tax. Only the top-up amount is added to your balance. The fee and tax are separate.",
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
          "A failed payment is not credited to your balance. If you were charged but your balance did not update, contact support with your payment receipt and we can trace it. Unused balance refunds are handled under our Terms of Service. Email billing@aquile.ai to request one.",
      },
    ],
  },
];
