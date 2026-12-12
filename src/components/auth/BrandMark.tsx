export function BrandMark() {
  return (
    <span className="inline-flex items-center gap-3 text-sm font-semibold text-[#f6f2eb]">
      <svg
        width="26"
        height="26"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 2.5 20.5 7.25v9.5L12 21.5l-8.5-4.75v-9.5L12 2.5Z" />
        <path d="M8.5 8.5h7m-7 3.5H14m-5.5 3.5h7" />
      </svg>
      <span>Eigen <span className="mx-1 text-[#e49d82]">/</span> DMS</span>
    </span>
  );
}
