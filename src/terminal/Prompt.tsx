export type PromptInfo = {
  cwd: string;
  status: number;
  time: string;
};

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path d={d} />
  </svg>
);

const TERM =
  "M1 3h14v10H1zm2.2 2.3L5.9 8l-2.7 2.7 1.1 1.1L8.1 8 4.3 4.2zM8.5 10v1.5H13V10z";
const FOLDER = "M1 3h5l1.5 1.8H15V13H1z";
const BRANCH =
  "M4 1a2 2 0 0 0-.8 3.8v6.4a2 2 0 1 0 1.6 0V10c4.5 0 7-1.6 7.2-5.2a2 2 0 1 0-1.6 0C10.2 7.3 8.4 8.4 4.8 8.4V4.8A2 2 0 0 0 4 1z";

/** First line of the two-line powerlevel10k prompt. */
const Prompt = ({ cwd, status, time }: PromptInfo) => (
  <div className="p10k" aria-label={`${cwd}, exit status ${status}`}>
    <span className="p10k-frame">╭─</span>
    <span className="p10k-left" aria-hidden="true">
      <span className="p10k-seg p10k-os">
        <Icon d={TERM} />
      </span>
      <span className="p10k-seg p10k-dir">
        <Icon d={FOLDER} />
        {cwd}
      </span>
      <span className="p10k-seg p10k-git">
        <Icon d={BRANCH} />
        main
      </span>
    </span>
    <span className="p10k-fill" />
    <span className="p10k-right" aria-hidden="true">
      <span className={`p10k-seg ${status ? "p10k-err" : "p10k-ok"}`}>
        {status ? `${status} ✘` : "✔"}
      </span>
      <span className="p10k-seg p10k-ctx">visitor@peterkam</span>
      <span className="p10k-seg p10k-time">{time}</span>
    </span>
  </div>
);

export default Prompt;
