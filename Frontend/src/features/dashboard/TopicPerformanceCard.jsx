import { BarChart3 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';

const BAR_GRADIENTS = [
  'from-[#6CA8FF] to-[#4F7DF3]',
  'from-[#66DCB8] to-[#2BB686]',
  'from-[#F9BE6C] to-[#ED9436]',
  'from-[#A896FA] to-[#7D66EB]',
  'from-[#5ED4D8] to-[#2EB0B8]',
];

function shortTopicLabel(topic) {
  if (!topic) return '';
  if (topic.toLowerCase().includes('data structures')) return 'DSA';
  if (topic.toLowerCase() === 'system design') return 'Sys Design';
  return topic;
}

export function TopicPerformanceCard({ topicPerformance }) {
  const topics = topicPerformance.slice(0, 5);

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="flex flex-row items-center gap-2.5 pb-2">
        <div className="h-8 w-8 rounded-xl bg-[var(--color-primary-light)] text-[var(--color-primary)] flex items-center justify-center">
          <BarChart3 className="h-4 w-4" aria-hidden="true" />
        </div>
        <CardTitle className="text-[17px]">Topic-wise Performance</CardTitle>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col justify-end pt-3">
        {topics.length === 0 ? (
          <p className="text-[13px] text-[var(--color-text-secondary)] py-6">
            Complete and evaluate an interview to see topic-wise scores.
          </p>
        ) : (
          <div className="flex items-end justify-between gap-3 pt-4 pb-1 h-48">
            {topics.map((item, idx) => {
              const gradient = BAR_GRADIENTS[idx % BAR_GRADIENTS.length];
              const heightPct = Math.max(18, Math.min(100, item.averageScore));
              return (
                <div
                  key={item.topic}
                  className="flex-1 min-w-0 h-full flex flex-col items-center justify-end"
                  title={`${item.topic}: ${item.averageScore}%`}
                >
                  <span className="text-[12px] font-semibold text-[var(--color-text-primary)] mb-1.5">
                    {item.averageScore}%
                  </span>
                  <div className="w-full max-w-[44px] h-28 flex items-end justify-center">
                    <div
                      className={`w-full rounded-t-xl rounded-b-md bg-gradient-to-b ${gradient} transition-all duration-300 shadow-xs`}
                      style={{ height: `${heightPct}%` }}
                      role="progressbar"
                      aria-valuenow={item.averageScore}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${item.topic} average score`}
                    />
                  </div>
                  <span className="mt-2.5 text-[12px] font-medium text-[var(--color-text-primary)] text-center leading-tight line-clamp-2">
                    {shortTopicLabel(item.topic)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
