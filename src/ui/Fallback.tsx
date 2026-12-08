export function Fallback() {
  return (
    <div className="absolute inset-0 bg-[#07080a]">
      <div className="absolute inset-x-0 bottom-24 px-6 md:px-10">
        <p className="max-w-md text-sm leading-6 text-[#d9d3c7]">
          This browser can't draw the gallery. The work is still here.
        </p>
        <a className="mt-3 inline-block font-mono text-sm" href="mailto:andrewkarev7@gmail.com">
          andrewkarev7@gmail.com
        </a>
      </div>
    </div>
  );
}
