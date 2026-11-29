import { Server, ShieldCheck } from "lucide-react";

type PrivacyBadgeProps = {
  mode: "local" | "server";
};

export default function PrivacyBadge({ mode }: PrivacyBadgeProps) {
  if (mode === "local") {
    return (
      <p className="tm-privacy tm-privacy--local">
        <ShieldCheck size={15} aria-hidden />
        Processed in your browser — your files never leave your device.
      </p>
    );
  }

  return (
    <p className="tm-privacy tm-privacy--server">
      <Server size={15} aria-hidden />
      Processed on our secure server and deleted immediately after conversion.
    </p>
  );
}
