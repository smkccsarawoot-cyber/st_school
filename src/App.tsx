import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  Compass,
  Download,
  Eye,
  EyeOff,
  MapPin,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Trees,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CampusAudioEngine } from './audio/campusAudio';
import {
  CAMPUS_LOCATIONS,
  CAMPUS_ZONES,
  CampusLocation,
  CampusZoneId,
} from './data/campusData';
import { CampusSceneController, createCampusScene } from './scene/createCampusScene';
import { buildStandaloneHtmlContent } from './utils/exportStandaloneHtml';

function formatThaiTime(hour: number): string {
  const normalized = ((hour % 24) + 24) % 24;
  const h = Math.floor(normalized);
  const m = Math.floor((normalized - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} น.`;
}

function getTimePhase(hour: number): { label: string; isNight: boolean; kind: 'dawn' | 'day' | 'dusk' | 'night' } {
  const h = ((hour % 24) + 24) % 24;
  if (h >= 5.25 && h < 7.75) return { label: 'ยามเช้า', isNight: false, kind: 'dawn' };
  if (h >= 7.75 && h <= 16.75) return { label: 'กลางวัน', isNight: false, kind: 'day' };
  if (h > 16.75 && h < 19.0) return { label: 'ยามเย็น', isNight: false, kind: 'dusk' };
  return { label: 'กลางคืน · เปิดไฟอาคารและถนน', isNight: true, kind: 'night' };
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<CampusSceneController | null>(null);
  const audioRef = useRef<CampusAudioEngine | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeZoneFilter, setActiveZoneFilter] = useState<CampusZoneId | 'all'>('all');
  const [menuOpen, setMenuOpen] = useState(true);
  const [labelsVisible, setLabelsVisible] = useState(true);
  const [timeHour, setTimeHour] = useState(10.5);
  const [webglError, setWebglError] = useState<string | null>(null);

  // Sound state
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [soundVolume, setSoundVolume] = useState(0.6);
  const [ambienceEnabled, setAmbienceEnabled] = useState(true);
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [audioUnlocked, setAudioUnlocked] = useState(false);

  const selectedLocation = useMemo<CampusLocation | null>(
    () => CAMPUS_LOCATIONS.find((l) => l.id === selectedId) ?? null,
    [selectedId]
  );

  const phase = useMemo(() => getTimePhase(timeHour), [timeHour]);

  const filteredZones = useMemo(() => {
    if (activeZoneFilter === 'all') return CAMPUS_ZONES;
    return CAMPUS_ZONES.filter((z) => z.id === activeZoneFilter);
  }, [activeZoneFilter]);

  useEffect(() => {
    const audio = new CampusAudioEngine();
    audioRef.current = audio;

    const unlockOnFirstGesture = () => {
      audio.unlock();
      setAudioUnlocked(true);
      window.removeEventListener('pointerdown', unlockOnFirstGesture);
      window.removeEventListener('keydown', unlockOnFirstGesture);
    };
    window.addEventListener('pointerdown', unlockOnFirstGesture, { once: true });
    window.addEventListener('keydown', unlockOnFirstGesture, { once: true });

    const container = mountRef.current;
    if (!container) return;

    const controller = createCampusScene({
      container,
      onSelectLocation: (locId) => {
        setSelectedId(locId);
        if (locId) {
          audioRef.current?.playFocusChime();
        }
      },
      onWebglError: (msg) => {
        setWebglError(msg);
      },
    });
    sceneRef.current = controller;

    return () => {
      window.removeEventListener('pointerdown', unlockOnFirstGesture);
      window.removeEventListener('keydown', unlockOnFirstGesture);
      controller.dispose();
      sceneRef.current = null;
      audio.dispose();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.setTimeOfDay(timeHour);
    audioRef.current?.setTimeOfDay(timeHour);
  }, [timeHour]);

  useEffect(() => {
    sceneRef.current?.setLabelsVisible(labelsVisible);
  }, [labelsVisible]);

  useEffect(() => {
    audioRef.current?.updateSettings({
      enabled: soundEnabled,
      volume: soundVolume,
      ambienceEnabled,
      sfxEnabled,
    });
  }, [soundEnabled, soundVolume, ambienceEnabled, sfxEnabled]);

  const handleSelectBuilding = (locId: string) => {
    audioRef.current?.unlock();
    setAudioUnlocked(true);
    setSelectedId(locId);
    sceneRef.current?.focusLocation(locId);
    audioRef.current?.playFocusChime();
  };

  const handleResetOverview = () => {
    audioRef.current?.unlock();
    setAudioUnlocked(true);
    setSelectedId(null);
    sceneRef.current?.resetOverview();
    audioRef.current?.playOverviewChime();
  };

  const handleTimePreset = (hour: number) => {
    audioRef.current?.unlock();
    setAudioUnlocked(true);
    setTimeHour(hour);
    audioRef.current?.playUiTick(hour >= 19 || hour <= 5 ? 540 : 780);
  };

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    if (next) {
      audioRef.current?.unlock();
      setAudioUnlocked(true);
      audioRef.current?.updateSettings({ enabled: true });
      audioRef.current?.playUiTick(820);
    }
  };

  const handlePlaySchoolBell = () => {
    audioRef.current?.unlock();
    setAudioUnlocked(true);
    if (!soundEnabled) {
      setSoundEnabled(true);
      audioRef.current?.updateSettings({ enabled: true, sfxEnabled: true });
    }
    if (!sfxEnabled) {
      setSfxEnabled(true);
      audioRef.current?.updateSettings({ sfxEnabled: true });
    }
    audioRef.current?.playSchoolBell();
  };

  const handleDownloadSingleHtml = () => {
    audioRef.current?.playUiTick(740);
    const html = buildStandaloneHtmlContent();
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'satthasamut-school-3d-map.html';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const surfaceClass = phase.isNight
    ? 'bg-slate-900/94 text-slate-100 border-slate-700/80 shadow-xl shadow-black/35'
    : 'bg-white/94 text-slate-900 border-slate-200/90 shadow-lg shadow-slate-900/10';

  const mutedTextClass = phase.isNight ? 'text-slate-400' : 'text-slate-500';
  const btnHoverClass = phase.isNight ? 'hover:bg-slate-800' : 'hover:bg-slate-100';
  const borderHairline = phase.isNight ? 'border-slate-700' : 'border-slate-200';

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-sky-200">
      {/* Isolated 3D WebGL Viewport */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* WebGL Error Fallback */}
      {webglError && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-900/90 p-6">
          <div className="max-w-md rounded-2xl border border-slate-700 bg-slate-800 p-6 text-center text-white shadow-2xl">
            <h2 className="text-lg font-bold">ไม่สามารถเปิดแผนที่ 3 มิติได้</h2>
            <p className="mt-2 text-sm text-slate-300">{webglError}</p>
          </div>
        </div>
      )}

      {/* Floating Thai Labels Projected from 3D World Coordinates */}
      <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
        {CAMPUS_LOCATIONS.map((loc) => {
          const isSelected = selectedId === loc.id;
          const zoneMeta = CAMPUS_ZONES.find((z) => z.id === loc.zone);
          return (
            <button
              key={loc.id}
              type="button"
              ref={(el) => sceneRef.current?.registerLabelElement(loc.id, el)}
              onClick={() => handleSelectBuilding(loc.id)}
              style={{ opacity: 0 }}
              className={`absolute top-0 left-0 flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-blue-500 ${
                isSelected
                  ? 'z-20 border-blue-700 bg-blue-600 text-white shadow-md shadow-blue-900/30'
                  : phase.isNight
                    ? 'border-slate-700 bg-slate-900/92 text-slate-100 shadow-md shadow-black/40 hover:border-blue-500 hover:bg-blue-600 hover:text-white'
                    : 'border-slate-200 bg-white/95 text-slate-800 shadow-md shadow-slate-900/12 hover:border-blue-500 hover:bg-blue-600 hover:text-white'
              }`}
            >
              <span
                className="inline-block h-2 w-2 shrink-0 rounded-full"
                style={{
                  backgroundColor: isSelected ? '#ffffff' : zoneMeta?.accentHex ?? '#2563eb',
                }}
              />
              <span>{loc.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Top-Left Brand & Quick Actions */}
      <header
        className={`fixed top-4 left-4 z-30 flex flex-wrap items-center gap-3 rounded-2xl border px-4 py-2.5 transition-colors duration-200 ${surfaceClass}`}
      >
        <div className="flex items-center gap-2.5 pr-1">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-sm font-bold text-white shadow-sm">
            ศ.ส.
          </div>
          <div>
            <h1 className="text-sm font-bold leading-tight whitespace-nowrap sm:text-base">
              โรงเรียนศรัทธาสมุทร
            </h1>
            <p className={`text-xs whitespace-nowrap ${mutedTextClass}`}>
              แผนที่โรงเรียน 3 มิติ · Low-Poly
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleResetOverview}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${borderHairline} ${btnHoverClass}`}
            title="กลับสู่มุมมองภาพรวม"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>มุมมองรวม</span>
          </button>

          <button
            type="button"
            onClick={() => {
              audioRef.current?.playUiTick(680);
              setLabelsVisible((v) => !v);
            }}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${borderHairline} ${btnHoverClass}`}
            title={labelsVisible ? 'ซ่อนป้ายชื่ออาคาร' : 'แสดงป้ายชื่ออาคาร'}
          >
            {labelsVisible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            <span>{labelsVisible ? 'ซ่อนป้าย' : 'แสดงป้าย'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadSingleHtml}
            className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap shadow-sm transition-colors hover:bg-blue-700"
            title="ดาวน์โหลดเป็นไฟล์ HTML เดี่ยว"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">ดาวน์โหลด HTML</span>
          </button>
        </div>
      </header>

      {/* Left Sidebar: Building Navigation Menu */}
      <aside className="fixed top-22 left-4 z-20 flex items-start gap-2">
        {menuOpen ? (
          <div
            className={`flex max-h-[calc(100vh-116px)] w-64 flex-col rounded-2xl border transition-colors duration-200 ${surfaceClass}`}
          >
            <div
              className={`flex items-center justify-between border-b px-3.5 py-2.5 ${
                phase.isNight ? 'border-slate-800' : 'border-slate-100'
              }`}
            >
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-blue-600" />
                <span className="text-xs font-bold">เลือกดูอาคารและสถานที่</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  audioRef.current?.playUiTick(620);
                  setMenuOpen(false);
                }}
                className={`rounded-lg p-1 transition-colors ${btnHoverClass}`}
                aria-label="พับเมนูอาคาร"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            </div>

            {/* Zone Filter Tabs */}
            <div
              className={`grid grid-cols-5 gap-1 border-b p-2 ${
                phase.isNight ? 'border-slate-800' : 'border-slate-100'
              }`}
            >
              {[
                { id: 'all', label: 'ทั้งหมด' },
                { id: 'north', label: 'หน้า' },
                { id: 'center', label: 'กลาง' },
                { id: 'west', label: 'ซ้าย' },
                { id: 'east', label: 'ขวา' },
              ].map((tab) => {
                const active = activeZoneFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      audioRef.current?.playUiTick(760);
                      setActiveZoneFilter(tab.id as CampusZoneId | 'all');
                    }}
                    className={`rounded-lg py-1 text-[11px] font-semibold transition-colors ${
                      active
                        ? 'bg-blue-600 text-white'
                        : `${mutedTextClass} ${btnHoverClass}`
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Scrollable Location List */}
            <nav className="campus-scroll flex-1 overflow-y-auto p-2.5">
              {filteredZones.map((zone) => {
                const items = CAMPUS_LOCATIONS.filter((l) => l.zone === zone.id);
                return (
                  <div key={zone.id} className="mb-3 last:mb-0">
                    <div className="mb-1 flex items-center gap-1.5 px-2">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: zone.accentHex }}
                      />
                      <span className={`text-[11px] font-bold ${mutedTextClass}`}>
                        {zone.label}
                      </span>
                    </div>
                    <div className="space-y-0.5">
                      {items.map((loc) => {
                        const isSelected = selectedId === loc.id;
                        return (
                          <button
                            key={loc.id}
                            type="button"
                            onClick={() => handleSelectBuilding(loc.id)}
                            className={`flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
                              isSelected
                                ? 'bg-blue-600 font-semibold text-white'
                                : btnHoverClass
                            }`}
                          >
                            <span className="truncate">{loc.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </nav>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              audioRef.current?.playUiTick(700);
              setMenuOpen(true);
            }}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${surfaceClass}`}
          >
            <MapPin className="h-4 w-4 text-blue-600" />
            <span>รายชื่ออาคาร</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        )}
      </aside>

      {/* Right Column: Day/Night Time Control + Sound Control Panel */}
      <div className="fixed top-4 right-4 z-30 flex w-60 flex-col gap-3">
        {/* Day / Night Time Control Bar */}
        <aside className={`rounded-2xl border p-3.5 transition-colors duration-200 ${surfaceClass}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              {phase.kind === 'dawn' && <Sunrise className="h-4 w-4 text-amber-500" />}
              {phase.kind === 'day' && <Sun className="h-4 w-4 text-amber-500" />}
              {phase.kind === 'dusk' && <Sunset className="h-4 w-4 text-rose-500" />}
              {phase.kind === 'night' && <Moon className="h-4 w-4 text-indigo-400" />}
              <span className="text-xs font-bold">เวลา กลางวัน / กลางคืน</span>
            </div>
            <span className="text-xs font-bold tabular-nums text-blue-600 dark:text-blue-400">
              {formatThaiTime(timeHour)}
            </span>
          </div>

          <p className={`mt-1 text-[11px] ${mutedTextClass}`}>{phase.label}</p>

          <div className="my-2.5">
            <input
              type="range"
              min={0}
              max={24}
              step={0.25}
              value={timeHour}
              onChange={(e) => setTimeHour(parseFloat(e.target.value))}
              aria-label="ปรับเวลา กลางวัน หรือ กลางคืน"
              className="time-slider w-full"
            />
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {[
              { label: 'เช้า', hour: 7 },
              { label: 'กลางวัน', hour: 12 },
              { label: 'เย็น', hour: 17.75 },
              { label: 'กลางคืน', hour: 21 },
            ].map((preset) => {
              const isClose = Math.abs(timeHour - preset.hour) < 0.6;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => handleTimePreset(preset.hour)}
                  className={`rounded-lg border py-1 text-[11px] font-semibold transition-colors ${
                    isClose
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : `${borderHairline} ${btnHoverClass}`
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </aside>

        {/* Sound Control Panel */}
        <aside className={`rounded-2xl border p-3.5 transition-colors duration-200 ${surfaceClass}`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-blue-600" />
              ) : (
                <VolumeX className="h-4 w-4 text-slate-400" />
              )}
              <span className="text-xs font-bold">เสียงประกอบ</span>
            </div>

            <button
              type="button"
              onClick={handleToggleSound}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                soundEnabled
                  ? 'border-blue-600 bg-blue-600 text-white hover:bg-blue-700'
                  : `${borderHairline} ${mutedTextClass} ${btnHoverClass}`
              }`}
            >
              {soundEnabled ? 'เปิดอยู่' : 'ปิดเสียง'}
            </button>
          </div>

          <div className="mt-2.5 flex items-center gap-2.5">
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={soundEnabled ? soundVolume : 0}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                audioRef.current?.unlock();
                setAudioUnlocked(true);
                setSoundVolume(v);
                setSoundEnabled(v > 0);
              }}
              aria-label="ปรับระดับเสียง"
              className="volume-slider flex-1"
            />
            <span className="w-9 text-right text-[11px] font-semibold tabular-nums">
              {soundEnabled ? `${Math.round(soundVolume * 100)}%` : '0%'}
            </span>
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => {
                audioRef.current?.unlock();
                setAudioUnlocked(true);
                const next = !ambienceEnabled;
                setAmbienceEnabled(next);
                audioRef.current?.playUiTick(next ? 760 : 520);
              }}
              className={`flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                soundEnabled && ambienceEnabled
                  ? phase.isNight
                    ? 'border-blue-500/50 bg-blue-500/20 text-blue-300'
                    : 'border-blue-200 bg-blue-50 text-blue-700'
                  : `${borderHairline} ${mutedTextClass} ${btnHoverClass}`
              }`}
            >
              <Trees className="h-3 w-3 shrink-0" />
              <span>บรรยากาศ</span>
            </button>

            <button
              type="button"
              onClick={() => {
                audioRef.current?.unlock();
                setAudioUnlocked(true);
                const next = !sfxEnabled;
                setSfxEnabled(next);
                if (next) audioRef.current?.playUiTick(820);
              }}
              className={`flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                soundEnabled && sfxEnabled
                  ? phase.isNight
                    ? 'border-blue-500/50 bg-blue-500/20 text-blue-300'
                    : 'border-blue-200 bg-blue-50 text-blue-700'
                  : `${borderHairline} ${mutedTextClass} ${btnHoverClass}`
              }`}
            >
              <Sparkles className="h-3 w-3 shrink-0" />
              <span>เอฟเฟกต์</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handlePlaySchoolBell}
            className={`mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border py-1.5 text-[11px] font-semibold transition-colors ${borderHairline} ${btnHoverClass}`}
          >
            <Bell className="h-3.5 w-3.5 text-amber-500" />
            <span>ฟังเสียงออดโรงเรียน</span>
          </button>

          {!audioUnlocked && soundEnabled && (
            <p className={`mt-1.5 text-center text-[10px] ${mutedTextClass}`}>
              คลิกที่ใดก็ได้บนแผนที่เพื่อเริ่มเสียงบรรยากาศ
            </p>
          )}
        </aside>
      </div>

      {/* Bottom Selected Building Info Card OR Subtle Navigation Hint */}
      {selectedLocation ? (
        <section
          className={`fixed bottom-4 left-1/2 z-30 w-[min(480px,92vw)] -translate-x-1/2 rounded-2xl border p-4 transition-colors duration-200 ${surfaceClass}`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className={`flex items-center gap-1.5 text-[11px] font-semibold ${mutedTextClass}`}>
                <span>{CAMPUS_ZONES.find((z) => z.id === selectedLocation.zone)?.label}</span>
                <span aria-hidden="true">·</span>
                <span>{selectedLocation.category}</span>
              </div>
              <h2 className="mt-0.5 text-base font-bold">{selectedLocation.name}</h2>
              <p className={`mt-1 text-xs leading-relaxed ${phase.isNight ? 'text-slate-300' : 'text-slate-600'}`}>
                {selectedLocation.description}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                audioRef.current?.playUiTick(580);
                setSelectedId(null);
              }}
              className={`shrink-0 rounded-lg p-1.5 transition-colors ${btnHoverClass}`}
              aria-label="ปิดรายละเอียด"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-3 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleResetOverview}
              className="rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
            >
              กลับสู่มุมมองรวม
            </button>
          </div>
        </section>
      ) : (
        <div
          className={`pointer-events-none fixed bottom-4 right-4 z-20 hidden items-center gap-2 rounded-xl border px-3 py-1.5 text-[11px] font-medium sm:flex ${surfaceClass}`}
        >
          <Compass className="h-3.5 w-3.5 text-blue-600" />
          <span>ลากซ้ายหมุน 360° · เลื่อนลูกกลิ้งซูม · ลากขวาเลื่อนมุมมอง · คลิกที่อาคารหรือป้ายเพื่อซูมดู</span>
        </div>
      )}
    </div>
  );
}
