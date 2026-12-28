import Matrix from "@/components/effects/matrix";
import TargetLock from "@/components/effects/target-lock";
import NeuralBackground from "@/components/layout/neural-background";
import SideNav from "@/components/layout/side-nav";
import StatusBar from "@/components/layout/status-bar";
import Contact from "@/components/section/contact";
import Experience from "@/components/section/experience";
import Intro from "@/components/section/intro";
import Overview from "@/components/section/overview";
import Projects from "@/components/section/projects";

export default function Home() {
  return (
    <div className="relative pb-7">
      <NeuralBackground />
      <Intro />
      <SideNav>
        <div className="px-6 lg:px-0">
          <Overview />
          <Experience />
          <Projects />
        </div>
      </SideNav>
      <Contact />
      <StatusBar />
      <TargetLock />
      <Matrix />
    </div>
  );
}
