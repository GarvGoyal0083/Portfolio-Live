import { services } from '../data/services.js';

// What I offer: a solid red page with three large rows. It passes over the city between
// Shadow_Gaming and Contact. While it covers the screen the car waits (see city/drive.js).
export default function Services() {
  return (
    <section id="services" className="services" data-pause aria-labelledby="services-title">
      <h2 id="services-title">Services</h2>
      <ul>
        {services.map((service) => (
          <li className="service" key={service.title}>
            <h3>{service.title}</h3>
            <p>{service.text}</p>
            <ul className="bullets">
              {service.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      <div className="buttons">
        <a className="button" href="#contact">
          Contact me
        </a>
      </div>
    </section>
  );
}
