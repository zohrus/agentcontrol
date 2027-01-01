import { Badge, cn } from "../components/index.ts";
import {
  type AddFolderRow,
  isAddFolder,
  type RepoOption,
  type Row,
  segmentsOf,
} from "./repo-options.ts";

function Highlighted({ text, terms }: { text: string; terms: readonly string[] }) {
  return segmentsOf(text, terms).map((piece, index) =>
    piece.hit ? (
      <mark key={index} className="rounded-sm bg-accent-soft text-inherit">
        {piece.text}
      </mark>
    ) : (
      <span key={index}>{piece.text}</span>
    ),
  );
}

type RowProps = {
  row: Row;
  terms: readonly string[];
  id: string;
  active: boolean;
  onPick: () => void;
  onHover: () => void;
};

const rowClass = (active: boolean): string =>
  cn("flex cursor-pointer flex-col gap-0.5 px-2.5 py-1.5", active && "bg-code");

function Folder({ row }: { row: AddFolderRow }) {
  return (
    <>
      <span className="font-semibold">Add folder</span>
      <span className="break-all text-[11px] text-muted">{row.addFolder}</span>
    </>
  );
}

function Repository({ row, terms }: { row: RepoOption; terms: readonly string[] }) {
  return (
    <>
      <span className="flex items-center gap-2">
        <span className="font-semibold">
          <Highlighted text={row.name} terms={terms} />
        </span>
        {row.discovered && <Badge>discovered</Badge>}
      </span>
      <span className="break-all text-[11px] text-muted">
        <Highlighted text={row.path} terms={terms} />
      </span>
    </>
  );
}

/** One row of the list: the name in bold and the full path under it, wrapped and never cut. */
export function OptionRow({ row, terms, id, active, onPick, onHover }: RowProps) {
  const title = isAddFolder(row) ? row.addFolder : row.path;
  return (
    <li
      role="option"
      id={id}
      aria-selected={active}
      title={title}
      className={rowClass(active)}
      onClick={onPick}
      onMouseEnter={onHover}
    >
      {isAddFolder(row) ? <Folder row={row} /> : <Repository row={row} terms={terms} />}
    </li>
  );
}
