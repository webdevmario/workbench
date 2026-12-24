import { useIsReadable, useIsSaved } from "@/services/storage-status";

/** Says when this browser won't save, or couldn't read what it had, so nobody loses work without knowing. */
export function StorageNotice() {
  const saved = useIsSaved();
  const readable = useIsReadable();

  return (
    <div role="alert">
      {!saved && (
        <p className="mb-6 rounded-xl border border-wb-danger bg-wb-danger-dim px-5 py-3 text-[0.9rem]">
          This browser isn&apos;t letting Workbench save, so new changes will be lost when you close it.
          Export your data in Settings to keep a copy.
        </p>
      )}
      {!readable && (
        <p className="mb-6 rounded-xl border border-wb-danger bg-wb-danger-dim px-5 py-3 text-[0.9rem]">
          Some of your saved data couldn&apos;t be read, so it isn&apos;t shown. A copy of it is kept in this
          browser.
        </p>
      )}
    </div>
  );
}
