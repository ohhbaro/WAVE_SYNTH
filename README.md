[<img width="auto" height="150" alt="logo" src="https://github.com/user-attachments/assets/414f0696-4642-4039-9d52-51e0b210cdd7" />](https://bartlomiejcwiklak.github.io/WAVE_SYNTH/)

is a real-time audio synthesis engine and oscilloscope, designed for precision sound generation and visualization.


### how to run

you can use the pre-built demo deployment [here](https://bartlomiejcwiklak.github.io/WAVE_SYNTH/) to skip all the hassle

but, if you'd rather not do that, then:

```bash
npm install && npm run dev
```
will do the trick just as well.


### key features

- **real-time synthesis**: high-performance audio generation powered by the web audio api and `audioworklet`.
- **diverse waveforms**: 10 distinct wave types including sine, square, sawtooth, triangle, pulse, organ, and more.
- **live oscilloscope**: instant visualization of the generated sound waves with a high-refresh-rate scope.
- **precision controls**: dynamic adjustment of frequency (20Hz - 4200Hz), amplitude, and phase.
- **keyboard piano**: play the synth like a piano using your qwerty keyboard (q→p row).
- **industrial design**: high-contrast, minimalist aesthetic with grid-based layouts and scanline effects.

### gallery
<img width="1710" height="878" alt="Screenshot 2026-04-30 at 22 48 21" src="https://github.com/user-attachments/assets/39efe0d5-d2c5-467d-96a5-10fd3454125d" />

### tech stack

- **core:** typescript
- **bundler:** vite
- **styling:** tailwind css 4
- **audio engine:** web audio api (audioworklets + analysernode)

### credits + acknowledgements
- created by [**bartlomiej cwiklak**](https://bartlomiejcwiklak.com)
- the project uses the **jetbrains mono** font by jetbrains.

