// Конфигурация сроков изготовления (в рабочих днях) для калькулятора продукции.
// Итоговый срок определяется по максимальному значению среди всех выбранных опций.

export const PRODUCTION_TIMES_DAYS = {
  // 1. Кашировка (2 или 3 слоя)
  layering: { min: 12, max: 15 },
  // 2. Шелкотрафаретная печать
  silkScreen: { min: 7, max: 10 },
  // 3. УФ-лак
  uvVarnish: { min: 15, max: 18 },
  // 4. Тиснение фольгой
  foilStamping: { min: 7, max: 10 },
  // 5. Конгревное тиснение
  embossing: { min: 7, max: 10 },
  // 6. Блинтовое тиснение
  debossing: { min: 7, max: 10 },
  // 7. Высечка (режим 'custom'; скругление углов не добавляет срок)
  dieCutting: { min: 8, max: 12 },
  // 8. Покраска торцов
  edgePainting: { min: 15, max: 18 },
  // 9. Кашировка + конгревное тиснение
  layeringAndEmbossing: { min: 15, max: 18 },
};

/**
 * Рассчитывает итоговый промежуток сроков изготовления (minDays / maxDays)
 * и признак доступности срочного изготовления (canRush).
 */
export const calculateProductionSchedule = (effectiveForm) => {
  const ranges = [];
  const hasLayering = effectiveForm.layering !== 'none';
  const hasEmbossing = effectiveForm.embossing !== 'none';

  if (hasLayering && hasEmbossing) {
    ranges.push(PRODUCTION_TIMES_DAYS.layeringAndEmbossing);
  } else {
    if (hasLayering) {
      ranges.push(PRODUCTION_TIMES_DAYS.layering);
    }
    if (hasEmbossing) {
      ranges.push(PRODUCTION_TIMES_DAYS.embossing);
    }
  }

  if (effectiveForm.silkSide1 > 0 || effectiveForm.silkSide2 > 0) {
    ranges.push(PRODUCTION_TIMES_DAYS.silkScreen);
  }

  if (effectiveForm.uvVarnish !== 'none') {
    ranges.push(PRODUCTION_TIMES_DAYS.uvVarnish);
  }

  if (effectiveForm.foilStamping !== 'none') {
    ranges.push(PRODUCTION_TIMES_DAYS.foilStamping);
  }

  if (effectiveForm.debossing !== 'none') {
    ranges.push(PRODUCTION_TIMES_DAYS.debossing);
  }

  if (effectiveForm.dieCutting === 'custom') {
    ranges.push(PRODUCTION_TIMES_DAYS.dieCutting);
  }

  if (effectiveForm.edgePainting === 'painted') {
    ranges.push(PRODUCTION_TIMES_DAYS.edgePainting);
  }

  if (ranges.length === 0) {
    return null;
  }

  const minDays = Math.max(...ranges.map((r) => r.min));
  const maxDays = Math.max(...ranges.map((r) => r.max));

  // Кнопка "Нужно быстрее" доступна для всех вариантов, кроме кашировки и кашировки + конгрева
  const canRush = !hasLayering;

  return { minDays, maxDays, canRush };
};
