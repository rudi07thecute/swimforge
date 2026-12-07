import InkOrbitFeatures from "@/components/ui/ink-orbit-features"

// The SwimForge app lives one folder up from this page (landing/ -> ./).
const APP_URL = "../"

export default function App() {
  return (
    <div className="min-h-screen bg-[#efefef] text-[#151515] dark:bg-[#0b0b0b] dark:text-[#eeeeee]">
      <header className="mx-auto flex max-w-[1180px] items-center justify-between px-5 py-5">
        <span className="text-lg font-bold tracking-tight">SwimForge</span>
        <a href={APP_URL} className="rounded-full border border-current/25 px-4 py-2 text-sm font-semibold hover:bg-black/5 dark:hover:bg-white/10">
          Open the app
        </a>
      </header>

      <section className="mx-auto max-w-[820px] px-5 pb-12 pt-10 text-center sm:pt-16">
        <h1 className="text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">Swim sessions built around you.</h1>
        <p className="mx-auto mt-5 max-w-[560px] text-base opacity-70 sm:text-lg">
          Tell SwimForge your age, level, time, stroke and goal. Get a full workout that fits your time, then log the swim and watch your rank climb.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a href={APP_URL} className="rounded-full bg-[#151515] px-6 py-3 font-semibold text-white hover:opacity-90 dark:bg-[#eeeeee] dark:text-[#121212]">
            Open SwimForge
          </a>
          <a href="#features" className="rounded-full border border-current/25 px-6 py-3 font-semibold hover:bg-black/5 dark:hover:bg-white/10">
            See features
          </a>
        </div>
      </section>

      <div id="features">
        <InkOrbitFeatures
          theme="auto"
          brand="SwimForge"
          title={"Smart *Swim*\nTraining Plans"}
          collaboration={{
            title: "Workouts Built Around You",
            description: "Enter your age, level, time, stroke and goal. SwimForge builds a warm-up, main set and cool-down that fits your time.",
          }}
          reports={{
            title: "Progress You Can See",
            description: "Every swim you log updates your distance, streak, rank and badges, so you always know how far you have come.",
          }}
          integrations={{
            title: "Everything In Four Tabs",
            description: "Home, Stats, Explore and Settings. Generate a workout, log the swim and check your progress in a few taps.",
            tools: ["Home", "Stats", "Explore", "Settings"],
          }}
          insights={{
            title: "Ranks And Badges",
            description: "Climb from Ripple to Ocean Legend and unlock 11 achievements as your total distance grows.",
          }}
        />
      </div>

      <footer className="mx-auto max-w-[820px] px-5 py-10 text-center text-xs opacity-60">
        SwimForge only provides general swimming training suggestions. It is not a substitute for advice from a qualified swimming coach or health professional.
      </footer>
    </div>
  )
}
