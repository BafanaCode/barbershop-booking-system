// src/components/customer/ServicesView.js
import React from "react";
import { Calendar, Scissors } from "lucide-react";
import { useBarbers, useServices } from "../../hooks/useCatalog";
import { formatZAR } from "../../utils/currency";
import {
  Alert,
  Button,
  EmptyState,
  Img,
  Initials,
  PageHeader,
  Spinner,
  Stars,
} from "../ui";

export default function ServicesView({ onSelectService }) {
  const { services, loading: svcLoading, error: svcError } = useServices();
  const { barbers, loading: barbersLoading, error: barbersError } = useBarbers();

  return (
    <div className="stack">
      <PageHeader
        title="Services & Barbers"
        subtitle="Select a service to jump straight to booking."
      />

      <Alert tone="error">{svcError || barbersError}</Alert>

      {svcLoading ? (
        <Spinner label="Loading services" />
      ) : services.length === 0 ? (
        <EmptyState
          icon={Scissors}
          title="No services available"
          children="The service catalogue is currently empty."
        />
      ) : (
        <div className="svc-grid">
          {services.map((svc) => (
            <article key={svc.id} className="svc">
              <div className="svc__img">
                <Img src={svc.image} alt={svc.name} fallbackLabel={svc.name} />
              </div>
              <div className="svc__body">
                <div className="svc__row">
                  <h3>{svc.name}</h3>
                  <span className="svc__price">{formatZAR(svc.price)}</span>
                </div>
                <span className="svc__meta">{svc.duration}</span>
                <div style={{ marginTop: 8 }}>
                  <Button
                    variant="primary"
                    size="sm"
                    block
                    icon={Calendar}
                    onClick={() => onSelectService(svc)}
                  >
                    Book service
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <div style={{ marginTop: 16 }}>
        <h2 style={{ fontSize: "1.25rem", marginBottom: 14 }}>Our Barbers</h2>
        {barbersLoading ? (
          <Spinner label="Loading barbers" />
        ) : barbers.length === 0 ? (
          <EmptyState
            title="No barbers listed"
            children="Barber profiles will appear here once configured."
          />
        ) : (
          <div className="team">
            {barbers.map((barber) => (
              <article key={barber.id} className="member">
                <Initials name={barber.name} size={56} />
                <div>
                  <h3>{barber.name}</h3>
                  <p>
                    {barber.specialty || "Barber"}
                    {barber.experience ? ` • ${barber.experience}` : ""}
                  </p>
                  {barber.rating != null && <Stars value={barber.rating} />}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
