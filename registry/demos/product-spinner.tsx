import { ProductBox, ProductSpinner } from "@/components/ui/product-spinner";

export default function ProductSpinnerDemo() {
  return (
    <ProductSpinner label="tea box" auto={16} tip={30} className="max-w-lg">
      <ProductBox
        width={190}
        height={270}
        depth={100}
        className="bg-accent text-accent-foreground"
        front={
          <div className="flex h-full flex-col justify-between p-5">
            <p className="text-sm font-medium">Kettle &amp; Co.</p>
            <svg viewBox="0 0 100 100" className="w-full fill-none stroke-current" strokeWidth="1.5">
              {Array.from({ length: 9 }, (_, i) => (
                <path key={i} d={`M50 92C${10 + i * 10} 70 ${10 + i * 10} 30 50 8`} />
              ))}
            </svg>
            <div>
              <p className="display text-2xl">Green no. 4</p>
              <p className="mt-1 text-sm">20 bags, 40 g</p>
            </div>
          </div>
        }
        right={
          <div className="flex h-full flex-col gap-4 p-4 text-sm">
            <p className="font-medium">To brew</p>
            <p>80°C water</p>
            <p>Two minutes</p>
            <p>No milk, please</p>
          </div>
        }
        back={
          <div className="flex h-full flex-col justify-between p-5">
            <p className="display text-2xl">Picked in April, before the rain.</p>
            <p className="text-sm">Grown on one hillside in Uji by the Mori family. Keep it somewhere dark and dry.</p>
          </div>
        }
        left={
          <div className="flex h-full items-end p-4">
            <span className="h-14 w-full bg-[repeating-linear-gradient(90deg,currentColor_0_2px,transparent_2px_4px,currentColor_4px_5px,transparent_5px_9px)]" />
          </div>
        }
      />
    </ProductSpinner>
  );
}
