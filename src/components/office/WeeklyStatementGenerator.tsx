import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card } from '@/components/ui/card';

interface WeeklyStatementGeneratorProps {
  onSuccess: () => void;
}

const WeeklyStatementGenerator = ({ onSuccess }: WeeklyStatementGeneratorProps) => {
  const [projectId, setProjectId] = useState('');
  const [weekStart, setWeekStart] = useState('');

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <p className="text-muted-foreground text-center py-8">
          Afrekenstaat functionaliteit wordt geïmplementeerd in fase 2
        </p>
      </Card>
    </div>
  );
};

export default WeeklyStatementGenerator;
