import { motion, MotionConfig, useScroll, useSpring, useTransform } from "motion/react";

export default function ScrollProgressRibbon() {
  const { scrollY, scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
    restDelta: 0.001,
  });
  const opacity = useTransform(scrollY, [24, 96], [0, 1]);

  return (
    <MotionConfig reducedMotion="user">
      <div aria-hidden="true" className="scroll-progress-ribbon">
        <motion.div className="scroll-progress-ribbon-fill" style={{ scaleX, opacity }} />
      </div>
    </MotionConfig>
  );
}
