// The text of one stop: a white panel on the left (desktop) or a white sheet below the city (phone).
// `data-stop` tells the 3D drive where the car has to be (see city/drive.js).
export default function Stop({ id, title, children }) {
  return (
    <section id={id} className="stop" data-stop={id} aria-labelledby={`${id}-title`}>
      <div className="panel">
        <h2 id={`${id}-title`}>{title}</h2>
        {children}
      </div>
    </section>
  );
}
