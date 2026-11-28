# Weekly program scheduler

The plan builder has seven steps: Categories, Weekly structure, Duration & difficulty, Choose program, Review program, Schedule workouts, and Rules. The former Training focus question is removed; old focus drafts reopen at Schedule workouts.

Schedule workouts shows seven 24-hour clocks. Location-colored continuous arcs project Profile training-location availability, with real gaps retained. Scheduled session wedges and AM/PM start times are shown separately. Multiple workout letters can share a weekday. Workout letters may be booked repeatedly on the same or different weekdays. Each booking has an independent ID; selecting an existing booking from the clock dropdown edits only that instance. Each new confirmation adds another booking. Users choose a workout, location, time and duration in a day dialog. Saved availability informs the choices but users can schedule outside it.

The recurring weekday-to-workout mapping is kept in `weeklyWorkoutSchedule`; times/locations also project into the existing `locationSchedule`. Every workout must have a valid day/time before progression or saving. Save Plan materializes the reviewed week-one sessions, including main exercise edits, preparation and cooldown, into saved workout snapshots and real timed plan assignments in one planning-store commit. Existing unrelated library workouts are retained. Completed assignments block replacement. This saves the configured week; it does not enroll or publish a shared program or create every future week automatically.

Source exercise/media references are retained when available. Original starter preparation retains its own movement name and instructions rather than substituting another exercise to force a match.

Verification: `scripts/test-weekly-workout-schedule.cjs`, `scripts/test-plan-builder-steps.cjs`, plus the `program weekly scheduler` and `configured plan save commits` cases in `scripts/test-planning.cjs`. Browser verification uses unsaved local draft choices; no member plan is saved during the UI check.

The day ledger projects all program-week dates from the configured starting week. A selected workout is confirmed with the check beside time/duration; other workouts already on that weekday remain. Clear dates clears the weekday, while the trash control removes only the selected workout. Duration controls normalize to five-minute steps.

Red ledger dots open explanations for interval overlaps against other draft workouts and the member Calendar (planned assignments, personal events, and loaded coaching bookings), or workout-to-workout rest gaps below 120 minutes from the end of one to the start of the other. Warnings are informational. Untimed events are not compared; missing calendar duration uses an explicitly labeled 45-minute assumption. Editing a saved plan excludes its own existing assignments to avoid self-conflicts. This does not fetch unrelated third-party calendars or create future weekly bookings.
