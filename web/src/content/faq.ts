/** Rendered on the home page and, from this same list, as FAQPage structured data. */
export const FAQ = [
  {
    q: "What is a good download speed?",
    a: "Roughly: 25 Mbps covers one 4K stream, 100+ Mbps handles several at once or a busy household, and gigabit (900+ Mbps) mainly matters for large file transfers rather than everyday browsing or video calls.",
  },
  {
    q: "Why does upload speed matter?",
    a: "Upload is what limits video calls, cloud backups, and livestreaming. It's typically far lower than download on most home connections, which is normal and expected, not a fault.",
  },
  {
    q: "What is ping (latency)?",
    a: "How long a signal takes to reach our server and back, in milliseconds. Lower is better. It decides whether a game or video call feels instant or laggy, independent of your Mbps.",
  },
  {
    q: "What is jitter?",
    a: "How much your ping varies from one moment to the next. A connection with low ping but high jitter can still cause choppy calls, because packets arrive unevenly even though the average delay looks fine.",
  },
  {
    q: 'What does "Ping under load" (bufferbloat) mean?',
    a: "Your ping measured while the connection is busy downloading, instead of idle. A big jump, say 20 ms idle to 400 ms loaded, means data is queuing up on its way to you, and is why calls can lag while something else is downloading in the background.",
  },
  {
    q: "Why do my results change each time I test?",
    a: "Server load, Wi-Fi interference, other devices on your network, and your provider's peak-hour congestion all shift the number from run to run. That's true of every speed test. Treat one result as a data point and compare several.",
  },
  {
    q: "Is Speedtest4u free? Do I need an account?",
    a: "Yes, it's free, and no, you don't. There's no sign-up, no app to install and no payment. Open the page and press GO.",
  },
];
