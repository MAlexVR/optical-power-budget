import type { Location } from '@/domain/optical-budget';
import StageCloseUp from '../StageCloseUp';

/** Section illustration: a framed crop of the same 3D equipment shown in the network scene. */
export default function ComponentIllustration({
  stage,
  title,
  ratio,
  secondRatio,
}: {
  stage: Location;
  title: string;
  ratio?: number;
  secondRatio?: number | null;
}) {
  return <StageCloseUp stage={stage} title={title} ratio={ratio} secondRatio={secondRatio} />;
}
