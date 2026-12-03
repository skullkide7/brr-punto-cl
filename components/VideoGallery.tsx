const videos = [
  '/videos/gallery-1.mp4',
  '/videos/gallery-2.mp4',
  '/videos/gallery-3.mp4',
];

export default function VideoGallery() {
  return (
    <section className="mx-auto grid max-w-6xl grid-cols-1 gap-4 px-4 py-10 md:grid-cols-3">
      {videos.map((src, i) => (
        <video
          key={i}
          className="aspect-[9/16] w-full rounded-card border-2 border-tan object-cover"
          autoPlay
          loop
          muted
          playsInline
        >
          <source src={src} type="video/mp4" />
        </video>
      ))}
    </section>
  );
}
