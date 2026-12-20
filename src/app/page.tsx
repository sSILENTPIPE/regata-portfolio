import { Experience } from "@/components/Experience";
import { PortfolioStateProvider } from "@/context/PortfolioStateContext";

export default function Home() {
  return (
    <PortfolioStateProvider>
      <Experience />
    </PortfolioStateProvider>
  );
}
