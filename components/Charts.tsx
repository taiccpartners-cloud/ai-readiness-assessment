import React from 'react';
import {
  ResponsiveContainer,
  BarChart as RechartsBarChart,
  PieChart as RechartsPieChart,
  LineChart as RechartsLineChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  Bar,
  Pie,
  Cell,
  Line,
} from 'recharts';
import { SectionScores } from '../types';

interface ChartProps {
  svgRef: React.RefObject<SVGSVGElement>;
  theme: 'light' | 'dark';
}

interface BarChartProps extends ChartProps {
  scores: SectionScores;
}

interface PieChartProps extends ChartProps {
  data: { [key: string]: number };
}

interface LineChartProps extends ChartProps {
  data: { [key: string]: number };
}

const themeColors = {
    light: {
        text: '#1f2937', // gray-800
        grid: '#e5e7eb', // gray-200
        tooltipBg: 'rgba(255, 255, 255, 0.8)',
        tooltipBorder: '#d1d5db', // gray-300
    },
    dark: {
        text: '#f9fafb', // gray-50
        grid: '#4b5563', // gray-600
        tooltipBg: 'rgba(31, 41, 55, 0.8)', // gray-800
        tooltipBorder: '#4b5563', // gray-600
    }
}

export const BarChart: React.FC<BarChartProps> = ({ scores, svgRef, theme }) => {
  const data = Object.entries(scores)
    .filter(([key]) => key !== 'Overall Score')
    .map(([name, score]) => ({ name, score: parseFloat(score.toFixed(1)) }));

  const colors = themeColors[theme];

  return (
    <ResponsiveContainer width="100%" height={300}>
      <RechartsBarChart data={data} ref={svgRef}>
        <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} />
        <XAxis dataKey="name" stroke={colors.text} />
        <YAxis domain={[0, 5]} stroke={colors.text} />
        <Tooltip 
            contentStyle={{ backgroundColor: colors.tooltipBg, border: `1px solid ${colors.tooltipBorder}`, color: colors.text }}
            cursor={{fill: 'rgba(128,128,128,0.1)'}}
        />
        <Bar dataKey="score" fill="#3B82F6" name="Section Score" />
      </RechartsBarChart>
    </ResponsiveContainer>
  );
};

const PIE_COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

export const PieChart: React.FC<PieChartProps> = ({ data, svgRef, theme }) => {
  const chartData = Object.entries(data).map(([name, value]) => ({ name, value }));
  const colors = themeColors[theme];

  return (
    <ResponsiveContainer width="100%" height={300}>
      <RechartsPieChart ref={svgRef}>
        <Pie
          data={chartData}
          cx="50%"
          cy="50%"
          labelLine={false}
          outerRadius={100}
          fill="#8884d8"
          dataKey="value"
          // FIX: The 'percent' property was inferred as 'unknown'. Typing the argument as 'any' bypasses this, allowing correct calculation and formatting.
          label={({ name, percent }: any) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
        >
          {chartData.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
          ))}
        </Pie>
        <Tooltip 
             contentStyle={{ backgroundColor: colors.tooltipBg, border: `1px solid ${colors.tooltipBorder}`, color: colors.text }}
        />
        <Legend wrapperStyle={{color: colors.text}} />
      </RechartsPieChart>
    </ResponsiveContainer>
  );
};

export const LineChart: React.FC<LineChartProps> = ({ data, svgRef, theme }) => {
    const chartData = Object.entries(data).map(([name, score]) => ({ name, score }));
    const colors = themeColors[theme];

    return (
        <ResponsiveContainer width="100%" height={300}>
            <RechartsLineChart data={chartData} ref={svgRef}>
                <CartesianGrid strokeDasharray="3 3" stroke={colors.grid}/>
                <XAxis dataKey="name" stroke={colors.text} />
                <YAxis domain={[0,5]} stroke={colors.text} />
                <Tooltip
                    contentStyle={{ backgroundColor: colors.tooltipBg, border: `1px solid ${colors.tooltipBorder}`, color: colors.text }}
                />
                <Legend wrapperStyle={{color: colors.text}}/>
                <Line type="monotone" dataKey="score" stroke="#8884d8" strokeWidth={2} name="Score" />
            </RechartsLineChart>
        </ResponsiveContainer>
    );
};