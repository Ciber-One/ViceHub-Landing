import { CheckCircle2, Gamepad2 } from "lucide-react";

export const Countdown = () => {
  return (
    <div
      data-testid="launch-status"
      className="inline-flex max-w-full flex-wrap items-center gap-x-5 gap-y-3 rounded-lg border border-white/12 bg-vice-bg2/75 px-5 py-4 backdrop-blur-md"
    >
      <span className="inline-flex items-center gap-2 font-heading text-xl font-semibold text-tprimary sm:text-2xl">
        <CheckCircle2 className="h-5 w-5 text-emerald-400" />
        Out now
      </span>
      <span className="h-5 w-px bg-white/12" />
      <span className="inline-flex items-center gap-2 text-sm font-semibold text-tsec">
        <Gamepad2 className="h-4 w-4 text-sunset" />
        PlayStation 5
      </span>
      <span className="text-sm font-semibold text-tsec">Xbox Series X|S</span>
    </div>
  );
};
