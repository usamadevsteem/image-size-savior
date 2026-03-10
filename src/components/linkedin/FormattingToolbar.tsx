import React from 'react';
import { Bold, Italic, Underline, Strikethrough, List, ListOrdered, CheckSquare, Undo2, Redo2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface FormattingToolbarProps {
  onFormat: (type: string) => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

const tools = [
  { type: 'bold', icon: Bold, label: 'Bold (𝗕)' },
  { type: 'italic', icon: Italic, label: 'Italic (𝘐)' },
  { type: 'underline', icon: Underline, label: 'Underline (U̲)' },
  { type: 'strikethrough', icon: Strikethrough, label: 'Strikethrough (S̶)' },
];

const listTools = [
  { type: 'bullet', icon: List, label: 'Bullet List' },
  { type: 'numbered', icon: ListOrdered, label: 'Numbered List' },
  { type: 'checklist', icon: CheckSquare, label: 'Checklist' },
];

const FormattingToolbar: React.FC<FormattingToolbarProps> = ({ onFormat, onUndo, onRedo, canUndo, canRedo }) => {
  return (
    <TooltipProvider delayDuration={300}>
      <div className="flex items-center gap-0.5 px-3 py-2 border-b border-border bg-muted/30 rounded-t-xl flex-wrap">
        {tools.map(tool => (
          <Tooltip key={tool.type}>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-foreground hover:bg-primary/10 hover:text-primary"
                onClick={() => onFormat(tool.type)}
              >
                <tool.icon className="w-4 h-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs">{tool.label}</TooltipContent>
          </Tooltip>
        ))}

        <Separator orientation="vertical" className="h-5 mx-1" />

        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8 text-foreground hover:bg-primary/10 hover:text-primary" onClick={onUndo} disabled={!canUndo}>
              <Undo2 className="w-4 h-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="text-xs">Undo</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8 text-foreground hover:bg-primary/10 hover:text-primary" onClick={onRedo} disabled={!canRedo}>
              <Redo2 className="w-4 h-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="text-xs">Redo</TooltipContent>
        </Tooltip>

        <Separator orientation="vertical" className="h-5 mx-1" />

        {listTools.map(tool => (
          <Tooltip key={tool.type}>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-foreground hover:bg-primary/10 hover:text-primary"
                onClick={() => onFormat(tool.type)}
              >
                <tool.icon className="w-4 h-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs">{tool.label}</TooltipContent>
          </Tooltip>
        ))}
      </div>
    </TooltipProvider>
  );
};

export default FormattingToolbar;
