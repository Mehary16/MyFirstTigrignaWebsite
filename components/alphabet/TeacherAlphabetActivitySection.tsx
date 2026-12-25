'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import TeacherAlphabetActivity from './TeacherAlphabetActivity';
import Button from '../ui/Button';

export default function TeacherAlphabetActivitySection() {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-[2rem] border border-slate-200 bg-slate-50/80 p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Advanced</p>
          <h2 className="text-lg font-semibold text-slate-950">Student alphabet activity log</h2>
          <p className="mt-1 text-sm text-slate-600">
            Edit or delete practice events. Most teachers only need the studio below—open this when troubleshooting.
          </p>
        </div>
        <Button type="button" variant="secondary" onClick={() => setOpen((value) => !value)}>
          {open ? (
            <>
              <ChevronUp className="h-4 w-4" aria-hidden />
              Hide activity log
            </>
          ) : (
            <>
              <ChevronDown className="h-4 w-4" aria-hidden />
              Show activity log
            </>
          )}
        </Button>
      </div>
      {open ? (
        <div className="mt-6 border-t border-slate-200 pt-6">
          <TeacherAlphabetActivity />
        </div>
      ) : null}
    </div>
  );
}