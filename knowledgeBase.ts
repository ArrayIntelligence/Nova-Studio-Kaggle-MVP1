export const KNOWLEDGE_BASE = {
  appName: "Nova Studio",
  appDescription: "Your all-in-one suite for unlocking productivity and creativity. Built for the modern workflow, designed for collaboration.",
  features: [
    {
      name: "Modular Architecture",
      description: "Nova Studio is built with a plug-and-play design. This means you can easily swap, replace, or extend any component, library, or feature to fit your specific needs."
    },
    {
      name: "Enterprise-Grade Security",
      description: "The platform is built with security, resilience, and scalability in mind, making it ready for any challenge. We prioritize protecting your data."
    },
    {
      name: "Themeable UI",
      description: "You can customize your workspace to fit your style and focus. There is a theme switcher in the header to change the application's appearance.",
    }
  ],
  components: {
    header: {
      name: "Header",
      description: "The main navigation bar at the top of the screen. It contains the app logo and name 'Nova Studio', and the Theme Switcher.",
    },
    themeSwitcher: {
        name: "Theme Switcher",
        description: "Located in the header, this dropdown allows you to change the visual theme of the application. Available themes include 'Black & Green', 'Black & Purple', 'White & Purple', and 'Dark Mode'."
    },
    chatbot: {
        name: "Nova Support Chatbot",
        description: "That's me! I'm an AI assistant you can drag around the screen. You can ask me questions about the application, and I'll do my best to help based on my knowledge of Nova Studio."
    }
  },
  howTo: [
    {
      question: "How do I change the theme?",
      answer: "You can change the theme by clicking on the theme switcher located in the top-right corner of the header. This will open a dropdown menu where you can select your preferred theme."
    },
    {
      question: "What can you help me with?",
      answer: "I can answer questions about Nova Studio's features, how to use different parts of the application, and provide general assistance. My knowledge is limited to the information I've been provided about this app."
    },
    {
      question: "Are you aware of the context of this website? What do you know?",
      answer: "Yes, absolutely. My purpose is to be an expert on the Nova Studio application. My knowledge is exclusively focused on its features, like the Modular Architecture and Themeable UI, and its components, like the Header and Theme Switcher. I do not have information about anything outside of Nova Studio. How can I help you with the app today?"
    }
  ]
};