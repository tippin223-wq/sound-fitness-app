# Sound Fitness product family

The Sound Fitness app is the parent product for Angles, Steady, Run Tracker, Graduate, and Soundworld Arcade. Use this directory to find each companion app and its saved source.

| Product | Role in Sound Fitness | Saved source |
| --- | --- | --- |
| Sound Fitness app | Main member experience for training, planning, nutrition, progress, and learning. | [Main app](https://github.com/tippin223-wq/sound-fitness-app) |
| Angles | Camera movement tracking with body landmarks, joint angles, and exercise feedback. | [Angles](https://github.com/tippin223-wq/sound-fitness-angles/tree/2f0d0e09ab84f5f3419822727ad568fda6843607) |
| Steady | Phone motion and balance exercises, breathing guidance, and movement games. | [Steady](https://github.com/tippin223-wq/steady/tree/20e882097fd000785cdc5c754a48cc6751492ca0) |
| Run Tracker | Dedicated running companion. The current Android foundation includes run models and controls; GPS route recording remains planned. | [Run Tracker](https://github.com/tippin223-wq/sound-fitness-run-tracker/tree/9fd592e04ed73c4814d5ad9784f580dab3df7d20) |
| Graduate | Learning companion with an intended focus on scholarly sources. The current prototype covers client education and coach training; scholarly-source learning remains planned. | [Graduate](https://github.com/tippin223-wq/sound-fitness-graduate/tree/d72dfde7501384a7863e430d539d08a88edf6dc7) |
| Soundworld Arcade | Fitness games and the Sound Fitness game layer. The current standalone app is a portal prototype. | [Soundworld Arcade](https://github.com/tippin223-wq/sound-world-arcade/tree/e354c36c4322592f902dc09330b4b7523bc1cdf5) |

## Relationship to the main app

The main app is the starting point for this product family. Each companion keeps its own source repository and build process. The saved source links require access to the private repositories.

This directory establishes product ownership and source locations. Launch links, native deep links, shared sign-in, and account synchronization need separate implementation and verification for each companion. Repository links open source code rather than a running app.

The machine-readable inventory is [catalog.json](catalog.json). Its integration status records these connections as planned.
