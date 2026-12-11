/* Término financiero con definición al tocarlo (Popover de shadcn/radix: funciona con dedo, ratón y teclado). */
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover.jsx';

export const GLOSARIO = {
  'Patrimonio neto': 'Lo que tienes menos lo que debes: activos + cuentas por cobrar − pasivos.',
  'Activos líquidos': 'Dinero disponible de inmediato: cuentas bancarias y efectivo.',
  'Activos': 'Todo lo que tienes y tiene valor: cuentas, efectivo, ahorro, inversiones.',
  'Pasivos': 'Obligaciones de pago: lo que debes a personas o entidades.',
  'Cuentas por cobrar': 'Dinero que otras personas o clientes te deben.',
  'Egresos': 'Todo el dinero que salió en gastos durante el periodo.',
  'Flujo neto': 'Ingresos menos ahorro asignado y egresos. Si es negativo, gastaste más de lo que entró y lo cubriste con saldo anterior.',
  'Tasa de ahorro': 'Porcentaje de tus ingresos que fue a ahorro e inversión. Una meta sana es 10–20 %.',
  'Págate primero': 'Separar un porcentaje de cada ingreso para tus metas antes de gastar.',
  'Ingresos por asignar': 'Ingresos que todavía no enviaste a tus metas según tus reglas de ahorro.',
  'Periodo': 'Tu mes financiero: empieza en tu día de corte y termina el día anterior del mes siguiente.',
  'Rendimiento': 'Ganancia o pérdida de una inversión frente a lo que pagaste por ella.',
  'Valor de mercado': 'Cuánto vale hoy tu inversión si la vendieras: unidades × precio actual × tipo de cambio.',
  'Tipo de cambio': 'Cuántos dólares vale una unidad de otra moneda. Si es en dólares, es 1.',
  'Liquidez': 'Qué tan rápido puedes usar un dinero sin perder valor.',
};

export function Term({ children, k }) {
  const key = k || (typeof children === 'string' ? children : '');
  const def = GLOSARIO[key];
  if (!def) return children;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" className="term" onClick={e => e.stopPropagation()} onKeyDown={e => e.stopPropagation()}>{children}</button>
      </PopoverTrigger>
      <PopoverContent className="term-pop" side="bottom" align="start" onClick={e => e.stopPropagation()}>
        <b>{key}</b><p>{def}</p>
      </PopoverContent>
    </Popover>
  );
}
