// src/components/Preview.tsx
export function Preview() {
  const { videoUrl, currentTime, captions, style, setCurrentTime, setPlaying, isPlaying } = useEditor();
  const videoRef = useRef<HTMLVideoElement>(null);
  
  // Sync video time to store
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const onTime = () => setCurrentTime(v.currentTime);
    v.addEventListener("timeupdate", onTime);
    return () => v.removeEventListener("timeupdate", onTime);
  }, []);
  
  // Find current caption
  const currentCaption = captions.find(c => currentTime >= c.start && currentTime < c.end);
  
  return (
    <div className="relative bg-black">
      <video
        ref={videoRef}
        src={videoUrl}
        className="w-full"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      {currentCaption && (
        <div
          className="absolute inset-x-0 bottom-8 flex justify-center pointer-events-none"
          style={{
            fontFamily: style.fontFamily,
            fontSize: style.fontSize,
            color: style.color,
            textShadow: `-2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000, 2px 2px 0 #000`,
          }}
        >
          <div className="px-4 py-2" style={{ backgroundColor: style.bg, borderRadius: 8 }}>
            {currentCaption.text}
          </div>
        </div>
      )}
    </div>
  );
}