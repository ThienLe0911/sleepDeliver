# Tasks F6b

- Trạng thái: **Đã duyệt** (Claude). Test đỏ → code → xanh → lint → chạy lại toàn bộ.
- Blast radius: file mới `src/data_types/music_set.ts`, `src/audio/{quantize,audio_director,web_audio_backend}.ts`, `data/audio/music_rain_station.json`; sửa `main_scene.ts`.

## T1. `MusicSetData` + validator ✅
## T2. `nextBoundary` (lượng tử hóa) ✅
## T3. `AudioDirector` (lớp, ghế, đổi bộ nhạc) với `FakeBackend` ✅
## T4. `WebAudioBackend` + nối `MainScene`, `?audio=0` ✅
## T5. Spike e2e, docs, kiểm tay ✅
