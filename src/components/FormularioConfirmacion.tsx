import { useState, type FormEvent } from "react";
import type { Lang } from "../data/content";

interface Fields {
  name: string;
  attending: string;
  attendingYes: string;
  attendingNo: string;
  bus: string;
  busYes: string;
  busNo: string;
  busNote: string;
  preboda: string;
  prebodaYes: string;
  prebodaNo: string;
  allergies: string;
  message: string;
  submit: string;
}

interface Props {
  lang: Lang;
  fields: Fields;
  successText: string;
  errorText: string;
}

type Status = "idle" | "submitting" | "success" | "error";

export default function FormularioConfirmacion({ lang, fields, successText, errorText }: Props) {
  const [status, setStatus] = useState<Status>("idle");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);

    if (data.get("company")) {
      setStatus("success");
      return;
    }

    setStatus("submitting");

    const payload = {
      lang,
      name: data.get("name"),
      attending: data.get("attending"),
      bus: data.get("bus"),
      preboda: data.get("preboda"),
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
      <p className="text-center text-ink bg-surface border border-line px-6 py-8" role="status">
        {successText}
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <div
        aria-hidden="true"
        style={{ position: "absolute", left: "-9999px", width: "1px", height: "1px", overflow: "hidden" }}
      >
        <label htmlFor="company">Company</label>
        <input type="text" id="company" name="company" tabIndex={-1} autoComplete="off" />
      </div>

      <label className="flex flex-col gap-1">
        <span className="text-xs tracking-wider uppercase text-ink-soft">{fields.name}</span>
        <input
          type="text"
          name="name"
          required
          className="border border-line bg-surface px-3 py-2 text-ink focus:outline-accent"
        />
      </label>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-xs tracking-wider uppercase text-ink-soft mb-1">{fields.attending}</legend>
        <label className="flex items-center gap-2 text-sm">
          <input type="radio" name="attending" value="yes" required /> {fields.attendingYes}
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="radio" name="attending" value="no" /> {fields.attendingNo}
        </label>
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-xs tracking-wider uppercase text-ink-soft mb-1">{fields.bus}</legend>
        <label className="flex items-center gap-2 text-sm">
          <input type="radio" name="bus" value="yes" required /> {fields.busYes}
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="radio" name="bus" value="no" /> {fields.busNo}
        </label>
        <p className="text-xs text-ink-soft">{fields.busNote}</p>
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-xs tracking-wider uppercase text-ink-soft mb-1">{fields.preboda}</legend>
        <label className="flex items-center gap-2 text-sm">
          <input type="radio" name="preboda" value="yes" required /> {fields.prebodaYes}
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="radio" name="preboda" value="no" /> {fields.prebodaNo}
        </label>
      </fieldset>

      <label className="flex flex-col gap-1">
        <span className="text-xs tracking-wider uppercase text-ink-soft">{fields.allergies}</span>
        <input
          type="text"
          name="allergies"
          className="border border-line bg-surface px-3 py-2 text-ink focus:outline-accent"
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-xs tracking-wider uppercase text-ink-soft">{fields.message}</span>
        <textarea
          name="message"
          rows={3}
          className="border border-line bg-surface px-3 py-2 text-ink focus:outline-accent"
        />
      </label>

      {status === "error" && (
        <p className="text-sm text-accent" role="alert">
          {errorText}
        </p>
      )}

      <button
        type="submit"
        disabled={status === "submitting"}
        className="border border-accent text-accent uppercase text-xs tracking-wider px-6 py-3 hover:bg-accent hover:text-surface transition-colors disabled:opacity-50"
      >
        {fields.submit}
      </button>
    </form>
  );
}
