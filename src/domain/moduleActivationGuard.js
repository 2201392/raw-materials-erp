export function isModuleActive(flags, moduleKey) {
  return flags[moduleKey] === true;
}

export function assertModuleActive(flags, moduleKey) {
  if (!isModuleActive(flags, moduleKey)) {
    throw new Error('هذه الوحدة جاهزة داخل النظام، ولكن لم يتم تفعيلها بعد.');
  }
}
