# Video pelancaran portal HMI IKN (1:30, 1920x1080)

- `capture.js`: screenshot desktop + mobile tiap sistem (data DUMMY sahaja, semua request Google di-block/mock)
- `scene.html`: scene Three.js (laptop + telefon 3D) + teks; `window.__setT(t)` untuk render ikut masa
- `render_frames.js`: render frame (`node render_frames.js <mula> <akhir>`), `make_audio.py`: muzik latar
- Edit `SYS`, `TOTAL` dan `T` (timeline) di `scene.html` untuk tukar kandungan/masa.
- Encode: `ffmpeg -framerate 30 -i frames/f%05d.jpg -i bed.wav -t 90 -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac out.mp4`
