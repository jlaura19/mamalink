/** Fictional demo areas. The order matches the USSD area menu. */
export const AREAS = [
  { id: "area-a", name: "Area A", facilityId: "fac-a", facility: "Area A Health Centre", chpId: "chp-mary", chpName: "Mary W." },
  { id: "area-b", name: "Area B", facilityId: "fac-b", facility: "Area B Dispensary", chpId: "chp-mary", chpName: "Mary W." },
  { id: "area-c", name: "Area C", facilityId: "fac-c", facility: "Area C Health Centre", chpId: "chp-john", chpName: "John K." },
];
export const areaById = (id: string) => AREAS.find((a) => a.id === id) ?? AREAS[0];
