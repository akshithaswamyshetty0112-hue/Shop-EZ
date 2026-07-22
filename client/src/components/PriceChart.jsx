import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Filler,
  Legend,
} from 'chart.js';
import { Line } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Filler,
  Legend
);

const PriceChart = ({ historicalPrices, symbol }) => {
  if (!historicalPrices || historicalPrices.length === 0) {
    return <div className="text-secondary text-center py-5">No price history available.</div>;
  }

  // Format dates for labels
  const labels = historicalPrices.map((hp) => {
    const d = new Date(hp.date);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  });

  const prices = historicalPrices.map((hp) => hp.price);

  // Determine overall direction for coloring
  const isPositive = prices[prices.length - 1] >= prices[0];
  const accentColor = isPositive ? 'rgba(16, 185, 129, 1)' : 'rgba(239, 68, 68, 1)';
  const fillColor = isPositive ? 'rgba(16, 185, 129, 0.08)' : 'rgba(239, 68, 68, 0.08)';

  const data = {
    labels,
    datasets: [
      {
        fill: true,
        label: `${symbol} Price`,
        data: prices,
        borderColor: accentColor,
        backgroundColor: fillColor,
        borderWidth: 2.5,
        pointRadius: 0,
        pointHoverRadius: 6,
        pointHoverBackgroundColor: accentColor,
        pointHoverBorderColor: '#fff',
        pointHoverBorderWidth: 2,
        tension: 0.25,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        mode: 'index',
        intersect: false,
        backgroundColor: '#1f2937',
        titleColor: '#9ca3af',
        bodyColor: '#ffffff',
        borderColor: 'rgba(255, 255, 255, 0.1)',
        borderWidth: 1,
        padding: 12,
        displayColors: false,
        callbacks: {
          label: function (context) {
            let label = context.dataset.label || '';
            if (label) {
              label += ': ';
            }
            if (context.parsed.y !== null) {
              label += new Intl.NumberFormat('en-US', {
                style: 'currency',
                currency: 'USD',
              }).format(context.parsed.y);
            }
            return label;
          },
        },
      },
    },
    scales: {
      x: {
        grid: {
          display: false,
        },
        ticks: {
          color: '#9ca3af',
          font: {
            family: 'Outfit',
            size: 11,
          },
          maxTicksLimit: 7,
        },
      },
      y: {
        grid: {
          color: 'rgba(255, 255, 255, 0.05)',
        },
        ticks: {
          color: '#9ca3af',
          font: {
            family: 'Outfit',
            size: 11,
          },
          callback: function (value) {
            return '$' + value;
          },
        },
      },
    },
  };

  return (
    <div style={{ height: '350px', width: '100%' }}>
      <Line data={data} options={options} />
    </div>
  );
};

export default PriceChart;
