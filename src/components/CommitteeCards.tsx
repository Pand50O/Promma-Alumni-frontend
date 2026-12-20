import type { CommitteeMember } from '@/lib/api';

export function PresidentCard({ member }: { member: CommitteeMember }) {
  return (
    <article className="flex w-full max-w-[1100px] flex-col items-center gap-[24px] rounded-[28px] bg-white p-[20px] pb-[32px] shadow-[0px_16px_48px_0px_#1f213314] lg:flex-row lg:gap-[56px] lg:py-[28px] lg:pl-[28px] lg:pr-[56px]">
      <img
        src={member.imageUrl}
        alt={member.name}
        width={400}
        height={500}
        className="aspect-[4/5] w-full max-w-[400px] shrink-0 rounded-[20px] object-cover lg:w-[400px]"
      />
      <div className="flex min-w-0 flex-col items-center gap-[20px] text-center lg:items-start lg:text-left">
        <p className="rounded-full bg-[#fbeaf0] px-[16px] py-[6px] text-[16px] font-bold text-[#c24a70]">
          {member.position}
        </p>
        <div className="flex flex-col gap-[6px]">
          <h2 className="text-[26px] font-bold leading-[1.2] sm:text-[30px] tracking-[0.015em] text-[#1f2022] lg:text-[40px]">
            {member.name}
          </h2>
          {member.generation && (
            <p className="text-[18px] font-light leading-[1.6] text-[#616161] lg:text-[20px]">
              {member.generation}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}

export function MemberGrid({ members }: { members: CommitteeMember[] }) {
  return (
    <ul className="grid w-full max-w-[1358.5px] grid-cols-1 gap-x-[32px] gap-y-[48px] sm:grid-cols-2 lg:grid-cols-3 xl:gap-x-[88px] xl:gap-y-[64px]">
      {members.map((member) => (
        <li
          key={member.id}
          className="mx-auto flex w-full max-w-[394.167px] flex-col items-center rounded-[24px] bg-white px-[12px] pb-[20px] pt-[12px] shadow-[0px_2px_5px_0px_#0000000d,0px_7px_22px_0px_#00000017]"
        >
          <img
            src={member.imageUrl}
            alt={member.name}
            width={370}
            height={430}
            loading="lazy"
            className="aspect-[370/430] h-auto w-full rounded-[16px] object-cover"
          />
          <div className="flex flex-col items-center gap-[10px] px-[8px] pt-[18px] text-center">
            <h3 className="text-[20px] font-bold leading-[1.6] text-[#1f2022]">{member.name}</h3>
            <p className="rounded-full bg-[#eef0f3] px-[14px] py-[4px] text-[16px] font-medium text-[#464646]">
              {member.position}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
