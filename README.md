# GesTalk website

**Live site: https://ahmedltaief.github.io**

GesTalk is a forearm band that reads muscle activity (EMG) and motion (IMU), and turns gestures into PC commands or spoken words for deaf users. This repository holds its website and the web version of the phone app.

GesTalk is my final-year project in electrical engineering. It started at TU Chemnitz (Germany), was finished at ENIS (Sfax, Tunisia), and was graded Excellent.

## What the site does

- **Live:** shows the EMG and IMU signals and the decoded gestures. Live data is private, so you need an account.
- **3D Live:** a 3D hand that follows the wrist of the person wearing the band.
- **Conversation:** live captions of what the hearing person says. The deaf person answers by gesture, and the answer is read aloud.
- **Mode:** controls the mouse and presentation slides of a PC.
- **Mobile app:** the phone app, running inside the page.

## How it works

1. **Sense:** two EMG sensors and one IMU, sampled at 2 kHz on a Teensy 4.1. An ESP32 handles the wireless link.
2. **Decode:** a model finds the gesture.
3. **Act:** the gesture becomes a word, a slide change or a click.

## Built with

HTML, JavaScript, Three.js, Flutter, Supabase, and Whisper for speech recognition in the browser.

## Contact

Mohamed Ahmed Ltaief, electrical engineer: [LinkedIn](https://www.linkedin.com/in/mohamed-ahmed-ltaief-76349b312) · mohamedahmedltaief1@gmail.com
