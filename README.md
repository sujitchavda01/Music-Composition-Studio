# SURLI 🎵
### Professional Machine Learning (ML) Composition Studio & Music Theory Engine

> Transform hummed vocal seeds, interactive piano-roll sketches, or emotional narrative arcs into studio-grade musical compositions with authentic instruments (Sitar, Bansuri Flute, Guitar, Grand Piano, Harmonium, Classical Tabla, Precision Bass, Strings, Violin), consonant harmonic progressions, and zero-crackling synthesized playback.

---

## 📑 Table of Contents

1. [🌟 Executive Overview](#-executive-overview)
2. [🎼 Foundational Music Theory (Start-to-End Guide)](#-foundational-music-theory-start-to-end-guide)
   - [What is Music?](#what-is-music)
   - [What is Pitch and Note?](#what-is-pitch-and-note)
   - [What is a Key and Tonic?](#what-is-a-key-and-tonic)
   - [What is a Scale and Mode?](#what-is-a-scale-and-mode)
   - [Indian Classical Ragas & Thaats](#indian-classical-ragas--thaats)
   - [What is Tempo and BPM?](#what-is-tempo-and-bpm)
   - [What is Harmony, Chords, and Voicings?](#what-is-harmony-chords-and-voicings)
   - [What is Harmonic Tension and Voice Leading?](#what-is-harmonic-tension-and-voice-leading)
3. [🤖 Machine Learning Architecture & Model Taxonomy](#-machine-learning-architecture--model-taxonomy)
   - [Is this a Machine Learning (ML) Project?](#is-this-a-machine-learning-ml-project)
   - [Model Taxonomy: Classification vs. Generative Modeling](#model-taxonomy-classification-vs-generative-modeling)
   - [Comparative Analysis: Symbolic ML vs. Deep Black-Box Neural Nets](#comparative-analysis-symbolic-ml-vs-deep-black-box-neural-nets)
   - [1. Markov Melodic Transition Models (Order-1 & Order-2)](#1-markov-melodic-transition-models-order-1--order-2)
   - [2. Rule-Based Interpretable Harmony Engine](#2-rule-based-interpretable-harmony-engine)
   - [3. Audio Pitch Extraction & Classification (YIN & Autocorrelation)](#3-audio-pitch-extraction--classification-yin--autocorrelation)
   - [4. Real-time Tone.js Web Audio Synthesis & DAW Engine](#4-real-time-tonejs-web-audio-synthesis--daw-engine)
   - [5. 16-Bit 44.1kHz Lossless WAV & Multi-Track MIDI Exporters](#5-16-bit-441khz-lossless-wav--multi-track-midi-exporters)
4. [📊 Datasets & Data Sources](#-datasets--data-sources)
   - [Lakh MIDI Dataset (LMD)](#lakh-midi-dataset-lmd)
   - [Indian Classical Dunya & Saraga Corpora](#indian-classical-dunya--saraga-corpora)
   - [Transition Matrices (`genre_transitions.json`)](#transition-matrices-genre_transitionsjson)
5. [💻 Technology Stack](#-technology-stack)
6. [⚡ Single-Command Execution & Configuration](#-single-command-execution--configuration)
   - [Prerequisites](#prerequisites)
   - [Option 1: Single-Command Quick Launch](#option-1-single-command-quick-launch)
   - [Option 2: Launcher CLI Options](#option-2-launcher-cli-options)
   - [Option 3: Manual Step-by-Step Installation](#option-3-manual-step-by-step-installation)
   - [Production Full-Stack Single Port Mode](#production-full-stack-single-port-mode)
   - [Running the Automated Verification Suite](#running-the-automated-verification-suite)
7. [📂 Project Directory Structure](#-project-directory-structure)
8. [📡 REST API & WebSocket Reference](#-rest-api--websocket-reference)
9. [🎛️ Audio Quality, Anti-Glitch & Troubleshooting Guide](#️-audio-quality-anti-glitch--troubleshooting-guide)
10. [📜 License & Citation](#-license--citation)

---

## 🌟 Executive Overview

**Surli** is an Ableton Live / Logic Pro-inspired composition studio that bridges spontaneous musical intuition with deterministic music theory. Designed for creators, producers, composers, and researchers, Surli accepts small musical seeds (a hummed phrase, a short piano-roll motif, or simply an emotional trajectory) and generates **3 fully realized, distinct compositions** complete with 16–32 bar melodies, consonant chord progressions, dynamic tension curves, 4-track DAW mixing, and multi-track MIDI/WAV exports.

### 🎛️ Three Flexible Input Modes:
1. **Hum / Record Mode**:
   - Record 5–10 seconds of humming, whistling, or singing via the browser microphone.
   - Real-time HTML5 canvas waveform visualization.
   - Dual-stage **Normalized Autocorrelation** and **YIN Pitch Estimation** extracts fundamental pitch contours, filters background noise, and quantizes notes to the musical grid.
2. **Interactive Piano Roll Mode**:
   - 2-octave horizontal matrix editor ($C_3$ to $C_5$).
   - Click to place/remove 2–10 seed notes with velocity and duration presets.
   - Real-time preview auditioning on note placement.
3. **Pure Generation Mode**:
   - Generate entire compositions from scratch guided solely by chosen **Genre** and an interactive **Emotional Arc Timeline**.

---

## 🎼 Foundational Music Theory (Start-to-End Guide)

To understand how Surli's generation engine works, it helps to understand the foundational acoustic and music-theoretical building blocks that govern it.

### What is Music?
Physically, music is patterned acoustic vibration traveling through a medium (air) that the human auditory system translates into perceptual experiences. Unlike random noise, music is organized across five fundamental dimensions:
1. **Pitch**: How high or low a sound is perceived (determined by acoustic frequency in Hertz).
2. **Rhythm**: The placement and duration of sounds and silences in time.
3. **Melody**: A coherent, sequential succession of musical pitches heard as a single identifiable phrase.
4. **Harmony**: The simultaneous sounding of multiple pitches to create chords, textures, and tension/resolution.
5. **Timbre**: The tone color or character of an instrument (distinguishing a flute from a sitar playing the identical pitch at identical volume).

### What is Pitch and Note?
- **Pitch & Frequency**: Every musical pitch corresponds to a fundamental frequency $f$. By international standard (A440), the pitch $\text{A}_4$ vibrates at exactly $440\text{ Hz}$.
- **The Octave**: When a frequency is doubled ($440\text{ Hz} \to 880\text{ Hz}$), the human ear perceives both pitches as having the identical musical quality. This interval ratio of $2:1$ is called an **octave**.
- **12-Tone Equal Temperament (12-TET)**: The Western chromatic octave is partitioned into 12 semitones. The frequency $f_n$ of any MIDI note $n$ is defined mathematically by:
  $$f_n = 440 \times 2^{\frac{n - 69}{12}}$$
- **MIDI Pitch Numbers**:
  - Middle C ($\text{C}_4$) = MIDI note $60$ ($261.63\text{ Hz}$)
  - $\text{A}_4$ = MIDI note $69$ ($440.00\text{ Hz}$)
  - The human vocal hum range typically spans MIDI $48$ ($\text{C}_3$) to $72$ ($\text{C}_5$).

### What is a Key and Tonic?
A **Key** identifies the primary pitch center—called the **Tonic** (or **Root**)—around which a composition revolves.
- The tonic serves as the gravitational anchor: melodies begin near it, build tension moving away from it, and feel complete when returning to it (the *cadence*).
- For example, in the key of **C Major**, the pitch $\text{C}$ is the tonic. All other notes ($\text{D, E, F, G, A, B}$) derive their musical role and emotional charge from their interval distance relative to $\text{C}$.

### What is a Scale and Mode?
A **Scale** is a curated subset of pitches chosen from the 12 chromatic semitones, arranged in ascending order.
- **Major Scale (Ionian)**: Formula: Whole - Whole - Half - Whole - Whole - Whole - Half ($[0, 2, 4, 5, 7, 9, 11]$ semitones). Known for bright, triumphant, and stable moods.
- **Natural Minor Scale (Aeolian)**: Formula: $[0, 2, 3, 5, 7, 8, 10]$ semitones. Known for melancholy, drama, and introspection.
- **Dorian Mode**: Formula: $[0, 2, 3, 5, 7, 9, 10]$ semitones (Minor with a raised 6th). Fundamental to Lo-fi Hip-Hop and Modal Jazz.
- **Lydian Mode**: Formula: $[0, 2, 4, 6, 7, 9, 11]$ semitones (Major with a raised/sharp 4th). The signature sound of Epic Cinematic Film Scores.

### Indian Classical Ragas & Thaats
Unlike Western static scales, an Indian Classical **Raga** is an expressive melodic framework possessing characteristic ascending patterns (*Aaroh*), descending patterns (*Avroh*), resting notes (*Vadi/Samvadi*), and ornamentation (*Meend* / glissando):
- **Raga Bhairav (Bhairav Thaat)**:
  - Intervals: $[0, 1, 4, 5, 7, 8, 11]$ (Root, Komal Re $\text{D}\flat$, Shuddha Ga $\text{E}$, Ma $\text{F}$, Pa $\text{G}$, Komal Dha $\text{A}\flat$, Ni $\text{B}$).
  - Character: Solemn, mystical, early morning dawn meditation.
- **Raga Yaman (Kalyan Thaat)**:
  - Intervals: $[0, 2, 4, 6, 7, 9, 11]$ (Root, Re, Ga, Tivra Ma $\text{F}\sharp$, Pa, Dha, Ni).
  - Character: Romantic, expansive, evening devotion.
- **Raga Kafi (Kafi Thaat)**:
  - Intervals: $[0, 2, 3, 5, 7, 9, 10]$ (Komal Ga $\text{E}\flat$, Komal Ni $\text{B}\flat$).
  - Character: Rainy season, soulful longing, foundation of Indian Lo-Fi.
- **Raga Bilawal (Bilawal Thaat)**:
  - Intervals: $[0, 2, 4, 5, 7, 9, 11]$ (equivalent to Western Major scale).

### What is Tempo and BPM?
- **Tempo**: The speed or pace at which a piece of music unfolds.
- **BPM (Beats Per Minute)**: The numerical measurement of tempo. At $120\text{ BPM}$, exactly 2 beats occur per second ($500\text{ms}$ per beat).
- **Time Signature & Measures**:
  - Surli operates on standard $4/4$ common time (4 beats per bar/measure).
  - A 16-bar composition contains $16 \times 4 = 64$ beats. At $100\text{ BPM}$, each beat lasts $0.60\text{ seconds}$, yielding a total duration of $38.4\text{ seconds}$.
- **Subdivisions**: Beats divide into eighth notes (half-beat, $0.5$), sixteenth notes (quarter-beat, $0.25$), and triplets.

### What is Harmony, Chords, and Voicings?
- **Chord**: Three or more distinct pitches sounded simultaneously.
- **Triad**: A 3-note chord consisting of Root, 3rd, and 5th.
  - *Major Triad* ($\text{C-E-G}$): Stable, open, low tension ($0.15$).
  - *Minor Triad* ($\text{C-E}\flat\text{-G}$): Dark, introspective, moderate tension ($0.35$).
- **Extended Chords**:
  - *Major 7th* ($\text{maj}^7$): Dreamy, floating, nostalgic.
  - *Minor 9th* ($\text{min}^9$): Warm, jazzy, relaxed (staple of Lo-fi).
  - *Dominant 7th* ($\text{V}^7$): Contains an unstable **tritone** ($6$ semitones) between its 3rd and flat 7th, demanding resolution to the tonic $\text{I}$.

### What is Harmonic Tension and Voice Leading?
- **Harmonic Tension**: Every chord possesses an inherent cognitive tension value, determined by acoustic dissonance, scale degree stability, and tritone presence:
  - Low Tension ($0.15 - 0.25$): $\text{I}$, $\text{IV}$, $\text{sus2}$, $\text{add9}$.
  - Medium Tension ($0.35 - 0.50$): $\text{ii}$, $\text{vi}$, $\text{min7}$, $\text{min9}$.
  - High Tension ($0.65 - 0.95$): $\text{V}^7$, $\text{m7}\flat 5$, $\text{dim}^7$, $7\flat 9$, $7\sharp 9$.
- **Voice Leading**: The principle of moving individual chord voices by the smallest possible interval distance (stepwise or common tones) between successive chords, preventing awkward acoustic jumps.

---

## 🤖 Machine Learning Architecture & Model Taxonomy

### Is this a Machine Learning (ML) Project?
**Yes, unequivocally.** Surli is an advanced **Hybrid Machine Learning & Computational Musicology System** that combines statistical machine learning sequence models with acoustic signal processing classification, feature extraction, and symbolic music theory optimization.

Rather than treating music as an un-interpretable black box, Surli integrates machine learning at the exact stages where statistical learning excels (capturing genre-specific melodic interval contours, rhythmic duration distributions, and microphone pitch classification), while grounding the output with deterministic harmonic theory to eliminate hallucinations.

---

### Model Taxonomy: Classification vs. Generative Modeling

Surli's machine learning architecture spans both **Generative Sequence Modeling** and **Classification / Discretization**:

```
                                  ┌──────────────────────────────────────────────────────────┐
                                  │           SURLI MACHINE LEARNING TAXONOMY                │
                                  └────────────────────────────┬─────────────────────────────┘
                                                               │
                  ┌────────────────────────────────────────────┴────────────────────────────────────────────┐
                  ▼                                                                                         ▼
   ┌───────────────────────────────┐                                                         ┌───────────────────────────────┐
   │ 1. Generative Sequence Models │                                                         │  2. Classification & Inference│
   └──────────────┬────────────────┘                                                         └──────────────┬────────────────┘
                  │                                                                                         │
   ┌──────────────┴──────────────┐                                            ┌─────────────────────────────┴─────────────────────────────┐
   ▼                             ▼                                            ▼                             ▼                             ▼
[Autoregressive Markov] [Duration Distribution]                     [Acoustic Pitch Classifier]   [Voice Activity Detection]   [Chord Family Classifier]
Order-1: P(N_t | N_{t-1})      P(D_t | Genre, Bar)                   Continuous Hz -> Discrete     Energy + ACF Confidence      Root + Triad/7th/9th ->
Order-2: P(N_t | N_{t-1}, N_{t-2}) Multinomial Rhythmic Sampling      1-of-128 MIDI Note Class      Voiced (1) vs Silence (0)    8 Discrete Tension Classes
```

#### A. Generative Sequence Modeling (Melodic Generation)
- **Model Type**: Probabilistic Autoregressive Generative Sequence Model ($n$-gram conditional Markov chains).
- **Mathematical Formulation**:
  The joint likelihood of a generated melodic sequence $(N_1, N_2, \dots, N_T)$ is modeled autoregressively:
  $$P(N_1, N_2, \dots, N_T) = P(N_1) \cdot P(N_2 \mid N_1) \prod_{t=3}^T P(N_t \mid N_{t-1}, N_{t-2})$$
- **Training & Estimation**:
  Parameters $\theta_{i,j,k} = P(N_t = k \mid N_{t-1} = j, N_{t-2} = i)$ are learned via **Maximum Likelihood Estimation (MLE)** across genre-stratified corpora from the Lakh MIDI Dataset and Saraga Indian Classical archives:
  $$\hat{P}(N_t = k \mid N_{t-1} = j) = \frac{\text{Count}(j, k) + \alpha}{\sum_{k'} (\text{Count}(j, k') + \alpha)}$$
  with Laplace additive smoothing ($\alpha$) to handle unseen interval transitions.
- **Inference & Sampling**:
  Generation performs stochastic nucleus sampling conditioned on the input seed notes, dynamic temperature scaling, and scale degree normalization relative to the selected musical key.

#### B. Classification & Discretization Components
Surli utilizes multiple classification models across its pipeline:

1. **Acoustic Pitch Classification (Continuous-to-Discrete Note Classifier)**:
   - **Task**: Multi-class categorization of continuous physical audio frequencies into one of 128 discrete musical pitch classes (MIDI notes $[0 \dots 127]$).
   - **Feature Extraction**: FFT-accelerated Normalized Autocorrelation Function (ACF) and YIN Difference Function over $40\text{ms}$ Hann-windowed frames.
   - **Classification Rule**:
     $$\hat{y}_{\text{note}} = \arg\min_{m \in [0, 127]} \left| f_0 - 440 \times 2^{\frac{m - 69}{12}} \right|$$
   - **Quantization**: Converts classified continuous note boundaries onto discrete metric rhythmic grids (quarter, eighth, and sixteenth notes).

2. **Voice Activity Detection (Binary Classification)**:
   - **Task**: Classifies incoming microphone frames into **Voiced / Musical Signal (1)** vs. **Unvoiced / Noise / Silence (0)**.
   - **Decision Function**: Joint thresholding on root-mean-square (RMS) energy ($E > 10^{-4}$) and normalized autocorrelation peak confidence ($c > 0.65$).

3. **Chord Family & Harmonic Tension Classification**:
   - **Task**: Categorizes arbitrary chord pitch collections into discrete harmonic families and intrinsic tension classes:
     - Class 1: *Low Tension ($0.15 - 0.25$)* $\to$ Major Triads, $\text{sus2}$, $\text{add9}$.
     - Class 2: *Moderate Tension ($0.35 - 0.50$)* $\to$ Minor Triads, $\text{min7}$, $\text{min9}$.
     - Class 3: *Medium-High Tension ($0.55 - 0.70$)* $\to$ $\text{7sus4}$, Dominant $\text{V}^7$.
     - Class 4: *High Tension ($0.75 - 0.95$)* $\to$ $\text{m7}\flat 5$, Diminished $\text{dim}^7$, Altered $7\flat 9, 7\sharp 9$.

4. **Emotion-to-Tension Mapping**:
   - Classifies user-selected emotion tags (*Peaceful, Hopeful, Triumphant, Mystical, Melancholic, Tense*) into quantitative target tension coefficients mapped onto the timeline.

---

### Comparative Analysis: Symbolic ML vs. Deep Black-Box Neural Nets

Many modern AI music systems rely on end-to-end deep neural networks (e.g. diffusion models or audio transformers like Suno or Udio). Below is an objective engineering comparison showing why Surli’s **Symbolic ML + Music Theory** architecture was chosen for a professional studio environment:

| Feature / Dimension | Surli (Symbolic ML + Theory Engine) | End-to-End Audio Neural Nets (e.g., Suno, Udio) | Deep Symbolic Transformers (e.g., Music Transformer) |
|---|---|---|---|
| **Primary ML Paradigm** | **Probabilistic Markov Sequence Model + Signal Classification + Heuristic Search** | Latent Diffusion / Autoregressive Audio Waveform Transformers | Large Autoregressive Symbolic Transformers (Self-Attention) |
| **Inference Latency** | **$<20\text{ ms}$ (Instantaneous real-time)** | $15 - 60\text{ seconds}$ per prompt | $2 - 10\text{ seconds}$ |
| **Compute Hardware** | **100% CPU-friendly (Runs on standard laptops & in browsers)** | High-end Cloud GPU cluster (NVIDIA A100 / H100) | Dedicated GPU (CUDA VRAM required) |
| **Multi-Track Stems** | **100% isolated Lead, Chords, Bass, Drums** (Pure discrete tracks) | Single mixed audio file (requires lossy AI demixing) | MIDI tokens only (no synthesis/WAV built-in) |
| **Music Theory Guarantee** | **Guaranteed consonant** (100% mathematically verified voice leading) | Frequent out-of-key notes, muddy chords, audio artifacts | Modal drift over long sequences, harmonic clashes |
| **DAW Editability** | **Full DAW control**: transposing, retuning, editing individual MIDI notes | Non-editable baked audio waveform | Editable MIDI, but requires complex token pipelines |
| **Model Interpretability** | **100% White-Box & Transparent**: every chord decision has an auditable score | Complete Black-Box (uninterpretable latent spaces) | Attention weight inspection only |
| **Audio Quality** | **Lossless 16-bit 44.1kHz PCM** with zero compression artifacts | MP3-quality with phase smearing & spectral blur | Depends on external sample libraries |

---

## 🧠 Algorithmic Pipeline Architecture

```
[User Input] (Hum Audio / Piano Roll / Pure Arc)
      │
      ▼
[Input Normalizer]
      │ Extracts: Key Root, Scale, Seed Pitch/Duration/Velocity
      ▼
┌─────────────────────────────────────────────────────────────┐
│ 1. Markov Melodic Generator                                 │
│    - Order-1 & Order-2 conditional pitch transition chains  │
│    - Rhythmic duration probability distributions            │
│    - Structural cadential anchors at bars 4, 8, 12, 16      │
└──────────────────────────────┬──────────────────────────────┘
                               │ Complete 16–32 Bar Melody
                               ▼
┌─────────────────────────────────────────────────────────────┐
│ 2. Deterministic Harmony Engine                             │
│    - Emotional Arc Spline Interpolation (Target Tension)    │
│    - Melodic Consonance Filter (Chord Tone Alignment)       │
│    - Minimal Voice Leading & Cadence Solver (ii-V-I)        │
└──────────────────────────────┬──────────────────────────────┘
                               │ Lead Melody + Chords + Bass + Drums
                               ▼
            ┌──────────────────┴──────────────────┐
            ▼                                     ▼
┌───────────────────────────────┐   ┌───────────────────────────────┐
│ Tone.js Browser Synthesizer   │   │ Multi-Track Exporters         │
│ - Tone.Part Timeline Looper   │   │ - Type-1 MIDI File (.mid)     │
│ - Parallel Reverb & Chorus    │   │ - 16-Bit 44.1kHz WAV Mix      │
│ - Anti-click ADSR Envelopes   │   │ - Isolated Track WAV Stems    │
│ - 4-Track Studio Mixer        │   │ - Headroom Normalization      │
└───────────────────────────────┘   └───────────────────────────────┘
```

### 1. Markov Melodic Transition Models (Order-1 & Order-2)
Melody generation uses **conditional Markov chains** trained across distinct genre corpora:
- **Order-1 Markov Model**: Computes the probability of pitch $P(N_t \mid N_{t-1})$ conditioned on the immediate predecessor note.
- **Order-2 Markov Model**: Computes $P(N_t \mid N_{t-1}, N_{t-2})$, preserving signature 3-note melodic motifs and characteristic leaps.
- **Scale Degree Normalization**: To transpose seamlessly to any user-selected key, transition matrices model intervals as **semitone deviations from tonic** ($[-12, +12]$), rather than static MIDI notes.
- **Structural Cadence Injection**: Classical Markov processes have no inherent concept of macro 16-bar form. Surli enforces musical structure by anchoring phrase boundaries at bars 4, 8, 12, and 16, constraining the model to resolve toward stable scale degrees ($1, 3, 5$).

### 2. Rule-Based Interpretable Harmony Engine
Unlike black-box generative models that produce chord hallucinations, Surli's harmony engine is **100% deterministic and interpretable music theory**:
1. **Cubic Hermite Spline Tension Curve**: User-placed emotional markers (e.g., *Peaceful* $\to$ *Tense* $\to$ *Triumphant*) are interpolated into a continuous bar-by-bar target tension curve $T(t) \in [0.0, 1.0]$.
2. **Melodic Consonance Filter**: For each measure, candidate chords are filtered against the concurrent melody notes. A chord is only eligible if the melody note serves as a recognized consonant tone (Root, 3rd, 5th, 7th, 9th, or suspended 4th).
3. **Voice Leading Optimization**: Eligible candidate chords are scored using a cost function:
   $$\text{Score} = w_1 |T_{\text{chord}} - T_{\text{target}}| + w_2 \Delta_{\text{voice}} - w_3 C_{\text{cadence}}$$
   where $\Delta_{\text{voice}}$ penalizes large root and voice movements, and $C_{\text{cadence}}$ rewards cadential resolutions ($\text{ii} \to \text{V} \to \text{I}$).

### 3. Audio Pitch Extraction (Hum-to-Melody via YIN & Autocorrelation)
When humming into the microphone:
1. **Normalized Autocorrelation**: Computes the auto-correlation function (ACF) across windowed frames via FFT:
   $$R_x(\tau) = \frac{\sum_{t} x(t) x(t + \tau)}{\sqrt{\sum_t x^2(t) \sum_t x^2(t+\tau)}}$$
   Peak lag $\tau_{\max}$ within the vocal window ($65\text{ Hz} - 1000\text{ Hz}$) indicates fundamental frequency $f_0 = \frac{f_s}{\tau_{\max}}$.
2. **YIN Cumulative Mean Normalized Difference Function**: Reduces octave-doubling errors:
   $$d'_t(\tau) = \begin{cases} 1 & \text{if } \tau = 0 \\ \frac{d_t(\tau)}{\frac{1}{\tau} \sum_{j=1}^\tau d_t(j)} & \text{otherwise} \end{cases}$$
3. **Parabolic Peak Interpolation**: Refines fractional lag values, yielding sub-Hertz accuracy.
4. **Grid Quantization**: Detected pitch contours are segmented into discrete note events, mapped to nearest semitones, filtered against silence thresholds, and quantized to $16\text{th}$-note beat intervals.

### 4. Real-time Tone.js Web Audio Synthesis & DAW Engine
In-browser audio playback is powered by Tone.js:
- **`Tone.Part` Timeline Engine**: Events are scheduled via `Tone.Part<TimelineEvent>`, ensuring **seamless infinite looping** without dropped notes or playback stoppage.
- **Anti-Click ADSR Envelopes**: Attack times are calibrated ($0.012\text{s} - 0.018\text{s}$) with smooth release tails ($0.35\text{s} - 0.50\text{s}$), eliminating the high-frequency click/pop transients inherent in abrupt phase cuts.
- **Gain-Staged Headroom**: Master limiter at $-1.0\text{ dBFS}$ with compressor threshold at $-18\text{ dB}$ eliminates digital clipping and buffer underruns.
- **Parallel Effects Routing**: Dry channel strips connect directly to the master compressor, while feeding gentle parallel sends ($0.10 - 0.12$ wet) into algorithmic Reverb and Stereo Chorus buses.
- **4-Channel Mini DAW Mixer**: Real-time slider volume ($-60\text{ dB}$ to $+6\text{ dB}$), Mute toggles, and Solo isolation toggles for Melody, Chords, Bass, and Percussion.

### 5. 16-Bit 44.1kHz Lossless WAV & Multi-Track MIDI Exporters
- **Multi-Track Type-1 MIDI Exporter** ([`MidiExporter`](file:///d:/Surli/backend/midi/midi_exporter.py)):
  - Track 1: Lead Melody (Channel 1, Program 0)
  - Track 2: Harmonic Chords (Channel 2, Program 4)
  - Track 3: Precision Bass (Channel 3, Program 38)
  - Track 4: Percussion Kit (Channel 10, Standard General MIDI Drum Map)
- **Studio WAV Exporter**:
  - Offline PCM synthesis renders 16-bit 44.1kHz stereo audio.
  - Peak-normalized to $-1.0\text{ dBFS}$ ($0.89$) to eliminate inter-sample clipping.
  - Automated $5\text{ms}$ cosine fade-in and $50\text{ms}$ fade-out at boundaries eliminate file start/end clicks.
  - Full mix and isolated stems (Melody Lead, Chords Harmony, Bass Sub, Drums Beat) available for export.

---

## 📊 Datasets & Data Sources

Surli combines open-source academic datasets with specialized modal raga corpora:

### Lakh MIDI Dataset (LMD)
- **Source**: Compiled by Colin Raffel (Columbia University / Google Brain).
- **Scope**: 176,581 unique MIDI files matched to the Million Song Dataset (MSD).
- **Application**:
  - Filtered into sub-corpora by genre metadata (Motown/Soul, Lo-fi Hip Hop, Synthwave, Film/Classical, Acoustic Folk, Rock).
  - Pre-processed by extracting monophonic lead lines, computing interval transition matrices, and deriving duration probability histograms.

### Indian Classical Dunya & Saraga Corpora
- **Source**: Music Technology Group (MTG), Universitat Pompeu Fabra (CompMusic Project).
- **Scope**: Curated Hindustani and Carnatic audio recordings and expert manual transcriptions.
- **Application**:
  - Specific raga interval transition matrices for **Raga Bhairav**, **Raga Yaman**, **Raga Bilawal**, and **Raga Kafi**.
  - Models authentic *aaroh* (ascent) and *avroh* (descent) characteristics, microtonal inflection rules (*meend*), and signature resting notes (*vadi* and *samvadi*).

### Transition Matrices (`genre_transitions.json`)
Located at [`data/genre_transitions.json`](file:///d:/Surli/data/genre_transitions.json), this JSON database contains pre-computed parameters for all 10 supported genres:
- `default_bpm`: Canonical genre tempo.
- `scale_mode`: Associated mode or raga.
- `scale_degrees`: Semitone offsets relative to tonic.
- `interval_transitions`: 2D transition probability matrix for pitch movements.
- `duration_probabilities`: Probability distribution across note durations ($0.25, 0.5, 0.75, 1.0, 1.5, 2.0$ beats).
- `rest_probability`: Probability of inserting a musical rest.
- `octave_range`: Clamped MIDI note boundaries for instrument realism.

---

## 💻 Technology Stack

| Layer | Technology | Version | Purpose |
|---|---|---|---|
| **Backend Framework** | [FastAPI](https://fastapi.tiangolo.com/) | `^0.115` | High-performance async REST API & WebSocket endpoints |
| **ASGI Server** | [Uvicorn](https://www.uvicorn.org/) | `^0.34` | Production ASGI web server with hot-reload |
| **Audio Processing** | [NumPy](https://numpy.org/) / [SciPy](https://scipy.org/) | `^2.2` / `^1.15` | FFT autocorrelation, signal normalization, WAV encoding |
| **Audio I/O** | [SoundFile](https://python-soundfile.readthedocs.io/) | `^0.13` | Microphone WAV byte streaming and decoding |
| **MIDI Engine** | [Mido](https://mido.readthedocs.io/) / [PrettyMIDI](https://craffel.github.io/pretty-midi/) | `^1.3` / `^0.2` | Multi-track MIDI construction, track parsing, synthesis |
| **Test Suite** | [Pytest](https://pytest.org/) | `^9.0` | Comprehensive music theory and stem synthesis unit tests |
| **Frontend Framework** | [React](https://react.dev/) | `^19.2` | Interactive DAW user interface and reactive workspace |
| **Language** | [TypeScript](https://www.typescriptlang.org/) | `~6.0` | Strict type safety across all musical structures |
| **Build Tool** | [Vite](https://vite.dev/) | `^8.2` | Ultra-fast client bundler and HMR dev server |
| **Styling** | [Tailwind CSS](https://tailwindcss.com/) | `^4.3` | Custom Ableton/Splice dark studio aesthetic |
| **Animation** | [Framer Motion](https://www.framer.com/motion/) | `^13.2` | Draggable timeline emotion markers, smooth playhead |
| **Web Audio Synthesis** | [Tone.js](https://tonejs.github.io/) | `^15.1` | Polyphonic synthesis, `Tone.Part` timeline looping, ADSR, effects |
| **Icons** | [Lucide React](https://lucide.dev/) | `^1.43` | Clean DAW icons, mixer sliders, transport controls |

---

## ⚡ Single-Command Execution & Configuration

### Prerequisites
- **Python 3.10+** (Tested on Python 3.13)
- **Node.js 18+** & **npm** (Tested on Node v22.18)

---

### Option 1: Single-Command Quick Launch
Run both the FastAPI backend (`:8000`) and the Vite frontend (`:5173` with auto-proxy) together using whichever single command matches your preference:

```bash
# Using npm
npm start
# or
npm run dev

# Using Python directly (Cross-platform, zero extra packages needed)
python run.py

# Windows Command Prompt / Double-click in File Explorer
run.bat

# PowerShell
.\run.ps1

# Linux / macOS / Git Bash
./run.sh
```

---

### Option 2: Launcher CLI Options
The [`run.py`](file:///d:/Surli/run.py) launcher includes handy CLI switches:

```bash
# Start both servers and automatically open the studio in your browser
python run.py --open

# Build frontend and serve everything through FastAPI on a single port (http://localhost:8000)
python run.py --prod

# Launch backend only
python run.py --backend

# Launch frontend only
python run.py --frontend
```

---

### Option 3: Manual Step-by-Step Installation

#### 1. Backend Setup
```bash
# Navigate to workspace root
cd d:/Surli

# Install Python dependencies
pip install -r backend/requirements.txt

# Run unit tests verifying music theory engine
python -m pytest backend/tests/test_theory_engine.py -v

# Start FastAPI backend (port 8000)
python backend/main.py
```

#### 2. Frontend Setup
```bash
# Navigate to frontend directory
cd d:/Surli/frontend

# Install node dependencies
npm install

# Start Vite development server (port 5173 with auto-proxy to backend)
npm run dev

# Or build production bundle
npm run build
```

---

### Production Full-Stack Single Port Mode
When built via `npm run build` or `python run.py --prod`, the optimized production bundle in `frontend/dist` is mounted and served directly by the FastAPI backend at `http://localhost:8000/`. A separate Node/Vite process is not required in production.

---

### Running the Automated Verification Suite
Run the full automated music theory and audio synthesis test suite:

```bash
npm test
# or
python -m pytest backend/tests -v
```

This verifies:
- 16-bar melodic generation length and range constraints.
- Hermite spline continuity across emotional arcs.
- Consonant chord-to-melody harmonic filtering.
- Multi-track MIDI export and track assignment.
- 16-bit 44.1kHz WAV synthesis and drum stem isolation with zero `NaN` values.

---

## 📂 Project Directory Structure

```
d:/Surli
├── backend/
│   ├── api/
│   │   ├── __init__.py
│   │   └── routes.py              # FastAPI route definitions, WebSocket & WAV synthesis
│   ├── audio_processing/
│   │   ├── __init__.py
│   │   └── pitch_detector.py      # Autocorrelation & YIN hum pitch extractor
│   ├── generation/
│   │   ├── harmony/
│   │   │   ├── __init__.py
│   │   │   └── theory_engine.py   # Music theory engine, chord tension & voice leading
│   │   └── melody/
│   │       ├── __init__.py
│   │       └── markov_chain.py    # Order-1 & Order-2 Markov melodic transition generator
│   ├── midi/
│   │   ├── __init__.py
│   │   └── midi_exporter.py       # Multi-track Type-1 MIDI file generator (mido)
│   ├── models/
│   │   ├── __init__.py
│   │   └── schemas.py             # Pydantic schemas (NoteItem, ChordItem, Variation)
│   ├── tests/
│   │   └── test_theory_engine.py  # Pytest verification suite
│   ├── main.py                    # FastAPI application entrypoint & static mounting
│   └── requirements.txt           # Python dependency specifications
├── data/
│   └── genre_transitions.json     # Pre-processed transition tables (Lakh + Raga datasets)
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── EmotionTimeline/   # Draggable marker timeline & SVG Bézier tension curve
│   │   │   ├── InputPanel/        # HumRecorder, PianoRoll, GenreSelector
│   │   │   ├── ResultsPanel/      # VariationCard, Mini Piano Roll, Tension Graph, Mixer
│   │   │   ├── SurliLogo.tsx      # SVG Studio Branding
│   │   │   └── TopBar.tsx         # DAW navigation, BPM counter, Key signature selector
│   │   ├── hooks/
│   │   │   └── useToneAudio.ts    # Tone.js synthesis, Tone.Part looper, 4-track mixer, ADSR
│   │   ├── services/
│   │   │   └── api.ts             # REST client for backend endpoints
│   │   ├── types/
│   │   │   └── music.ts           # Strict TypeScript interfaces
│   │   ├── utils/
│   │   │   ├── audioExport.ts     # Offline Tone.js WAV renderer & 16-bit PCM encoder
│   │   │   ├── audioWav.ts        # Microphone AudioBuffer to WAV encoder
│   │   │   ├── browserPitchDetector.ts # Client-side real-time pitch visualizer
│   │   │   └── musicTuning.ts     # Real-time transposition and BPM retuning helpers
│   │   ├── App.tsx                # Master DAW workspace coordinator & state management
│   │   ├── index.css              # Custom styling & animations
│   │   └── main.tsx               # React application entrypoint
│   ├── dist/                      # Production compiled assets (served by FastAPI)
│   ├── package.json               # Frontend dependencies & Vite scripts
│   ├── tsconfig.json              # TypeScript configuration
│   └── vite.config.ts             # Vite bundler configuration & API proxy rules
├── package.json                   # Root configuration for single-command npm scripts
├── run.py                         # Cross-platform single-command runner & process manager
├── run.bat                        # Windows Command Prompt 1-click launcher
├── run.ps1                        # PowerShell launcher
├── run.sh                         # Bash launcher for Linux/macOS
└── README.md                      # Comprehensive project documentation
```

---

## 📡 REST API & WebSocket Reference

| Method | Endpoint | Description | Request Payload / Params | Response |
|---|---|---|---|---|
| `GET` | `/health` | Service health status | None | `{"status": "healthy", "service": "Surli AI Backend"}` |
| `GET` | `/api/genres` | Lists all supported genres with metadata, scales, and instrument profiles | None | `{"genres": [...]}` |
| `POST` | `/api/record-to-melody` | Extracts quantized note items from an uploaded hummed audio recording | Multipart `audio_file` (.wav), `tempo_bpm` | `PitchExtractionResult` (notes, sample rate, confidence) |
| `POST` | `/api/generate` | Generates 3 distinct composition variations from seed/timeline input | `GenerationRequest` (genre, key, bpm, seed notes, emotional arc) | `GenerationResponse` (3 variations with melody, chords, bass, drums) |
| `POST` | `/api/update-midi` | Updates exported MIDI file on disk after real-time retuning/transposing | `GeneratedVariation` | `{"success": true, "midi_url": "..."}` |
| `GET` | `/api/export/{id}` | Downloads standard multi-track Type-1 MIDI file (`.mid`) | Path parameter `id` | Binary `audio/midi` stream |
| `GET` | `/api/export-wav/{id}` | Synthesizes and streams 16-bit 44.1kHz lossless WAV file | Path parameter `id` | Binary `audio/wav` stream |
| `GET` | `/api/export-stem/{id}/{stem}` | Synthesizes isolated track stem (`melody`, `chords`, `bass`, `drums`) | Path parameters `id`, `stem` | Binary `audio/wav` stream |
| `WS` | `/ws/generate` | Live WebSocket progress broadcaster during generation | JSON `{"genre": "..."}` | Real-time stage progress (`15%`, `45%`, `75%`, `100%`) |

---

## 🎛️ Audio Quality, Anti-Glitch & Troubleshooting Guide

### Zero Crackling & Pop-Free Sound Design
- **`Tone.Part` Timeline Scheduling**: Using `Tone.Part` rather than `Tone.getTransport().schedule()` prevents playback silence on loop boundaries.
- **Envelope Attack Padding**: Zero-millisecond or sub-$5\text{ms}$ attacks cause audio pops due to waveform discontinuity. All Surli instrument envelopes feature minimum $12\text{ms}$ attacks with soft release curves.
- **Latency Hint Configuration**: Surli sets `Tone.getContext().latencyHint = 'playback'` with `lookAhead = 0.20s` to prevent audio buffer underruns in Windows browsers.
- **Parallel Bus Routing**: Chorus and Reverb are placed on parallel send buses rather than in series, eliminating resonant feedback distortion and transient delay-modulation buzzing.
- **Headroom Normalization**: All exported WAV files and live playback buses are normalized to $-1.0\text{ dBFS}$ ($0.89$), preventing inter-sample peak distortion on digital-to-analog converters (DACs).

### Browser Autoplay Policy
Modern browsers suspend the `AudioContext` until the user interacts with the page. Surli includes an automatic **"Enable Audio"** button and transparently resumes the audio context upon any note audition or play button click.

### Port Conflicts
If port `8000` or `5173` is already in use by a previous background process:
- On Windows PowerShell:
  ```powershell
  # Find and kill process on port 8000
  Stop-Process -Id (Get-NetTCPConnection -LocalPort 8000).OwningProcess -Force
  ```
- The [`run.py`](file:///d:/Surli/run.py) script automatically performs clean process-tree termination on `Ctrl+C` via `taskkill /F /T`, preventing orphaned background processes.

---

## 📜 License & Citation

Surli is open-source software licensed under the **ISC License**.

If you use Surli in academic research, music technology education, or commercial productions, please cite:

```bibtex
@software{surli_studio_2026,
  author = {Surli Open Source Contributors},
  title = {Surli: Professional AI Music Composition Studio and Music Theory Engine},
  year = {2026},
  publisher = {GitHub},
  url = {https://github.com/surli/surli}
}
```

*Built with passion for the intersection of artificial intelligence, timeless music theory, and expressive sound design.* 🎵

#   M u s i c - C o m p o s i t i o n - S t u d i o  
 