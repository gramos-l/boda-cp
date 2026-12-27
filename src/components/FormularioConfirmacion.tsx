import { useState, type FormEvent } from "react";
import type { Lang } from "../data/content";

interface Fields {
  guest: string;
  name: string;
  allergies: string;
  allergiesPlaceholder: string;
  attending: string;
  attendingYes: string;
  attendingNo: string;
  message: string;
  messagePlaceholder: string;
  submit: string;
}

interface Props {
  lang: Lang;
  fields: Fields;
  successText: string;
  errorText: string;
}

type Status = "idle" | "submitting" | "success" | "error";

interface PillGroupProps {
  name: string;
  legend: string;
  options: Array<{ value: string; label: string }>;
  required?: boolean;
}

// Grupo de opciones con aspecto de botón-pastilla. Por debajo son radios de
// verdad (ocultos a la vista, no al lector de pantalla), así que funcionan con
// teclado y el formulario los valida y envía como cualquier radio.
function PillGroup({ name, legend, options, required = false }: PillGroupProps) {
  return (
    <fieldset className="rsvp-field">
      <legend className="rsvp-label mb-3">{legend}</legend>
      <div className="flex flex-col gap-2.5">
        {options.map((option, i) => (
          <label key={option.value} className="rsvp-pill">
            <input type="radio" name={name} value={option.value} required={required && i === 0} className="sr-only" />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function FormularioConfirmacion({ lang, fields, successText, errorText }: Props) {
  const [status, setStatus] = useState<Status>("idle");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);

    // Campo trampa para bots: una persona nunca lo ve ni lo rellena.
    if (data.get("company")) {
      setStatus("success");
      return;
    }

    setStatus("submitting");

    const payload = {
      lang,
      name: data.get("name"),
      attending: data.get("attending"),
      allergies: data.get("allergies"),
      message: data.get("message"),
    };

    try {
      const response = await fetch("/api/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error("request_failed");
      setStatus("success");
      form.reset();
    } catch {
      setStatus("error");
    }
  }

  if (status === "success") {
    return (
      <p className="text-center text-ink px-6 py-8" role="status">
        {successText}
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-7">
      <div
        aria-hidden="true"
        style={{ position: "absolute", left: "-9999px", width: "1px", height: "1px", overflow: "hidden" }}
      >
        <label htmlFor="company">Company</label>
        <input type="text" id="company" name="company" tabIndex={-1} autoComplete="off" />
      </div>

      <p className="rsvp-label opacity-70">{fields.guest}</p>

      <label className="rsvp-field">
        <span className="rsvp-label">{fields.name}</span>
        <input type="text" name="name" required autoComplete="name" placeholder={fields.name} className="rsvp-input" />
      </label>

      <label className="rsvp-field">
        <span className="rsvp-label">{fields.allergies}</span>
        <textarea name="allergies" rows={2} placeholder={fields.allergiesPlaceholder} className="rsvp-input" />
      </label>

      <PillGroup
        name="attending"
        legend={fields.attending}
        required
        options={[
          { value: "yes", label: fields.attendingYes },
          { value: "no", label: fields.attendingNo },
        ]}
      />

      <label className="rsvp-field">
        <span className="rsvp-label">{fields.message}</span>
        <textarea name="message" rows={3} placeholder={fields.messagePlaceholder} className="rsvp-input" />
      </label>

      {status === "error" && (
        <p className="text-sm text-accent" role="alert">
          {errorText}
        </p>
      )}

      <button type="submit" disabled={status === "submitting"} className="rsvp-submit">
        {fields.submit}
      </button>
    </form>
  );
}
