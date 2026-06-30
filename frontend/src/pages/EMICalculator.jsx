import React, { useState, useEffect } from 'react';
import { Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { Calculator, ArrowRight, HelpCircle } from 'lucide-react';

ChartJS.register(ArcElement, Tooltip, Legend);

const EMICalculator = () => {
  const [principal, setPrincipal] = useState(1000000);
  const [interestRate, setInterestRate] = useState(8.5);
  const [tenure, setTenure] = useState(120); // 10 years in months

  const [emi, setEmi] = useState(0);
  const [totalInterest, setTotalInterest] = useState(0);
  const [totalPayment, setTotalPayment] = useState(0);
  const [schedule, setSchedule] = useState([]);

  useEffect(() => {
    const p = parseFloat(principal);
    const r = parseFloat(interestRate) / 12 / 100;
    const n = parseInt(tenure);

    if (isNaN(p) || isNaN(r) || isNaN(n) || n <= 0) return;

    let calEmi = 0;
    if (r === 0) {
      calEmi = p / n;
    } else {
      calEmi = (p * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    }
    const finalEmi = parseFloat(calEmi.toFixed(2));
    const finalTotalPayment = parseFloat((finalEmi * n).toFixed(2));
    const finalTotalInterest = parseFloat((finalTotalPayment - p).toFixed(2));

    setEmi(finalEmi);
    setTotalPayment(finalTotalPayment);
    setTotalInterest(finalTotalInterest);

    // Amortization Schedule
    let balance = p;
    const scheduleList = [];
    for (let i = 1; i <= n; i++) {
      let interestComp = parseFloat((balance * r).toFixed(2));
      let principalComp = parseFloat((finalEmi - interestComp).toFixed(2));

      if (i === n) {
        principalComp = balance;
        interestComp = parseFloat((finalEmi - principalComp).toFixed(2));
        balance = 0;
      } else {
        balance = parseFloat((balance - principalComp).toFixed(2));
      }

      scheduleList.push({
        month: i,
        emi: finalEmi,
        principalComp,
        interestComp,
        balance: Math.max(0, balance)
      });
    }
    setSchedule(scheduleList.slice(0, 12)); // Display first 12 months for layout brevity
  }, [principal, interestRate, tenure]);

  return (
    <div className="space-y-8 animate-slide-up pb-16">
      {/* Title */}
      <div>
        <h2 className="font-display font-bold text-2xl text-slate-900 dark:text-white">EMI Amortization Calculator</h2>
        <p className="text-slate-400 text-xs mt-1">Simulate retail borrowing schedules and repayments</p>
      </div>

      <div className="grid md:grid-cols-3 gap-8 items-start">
        {/* Sliders & Inputs */}
        <div className="md:col-span-2 glass-card p-6 md:p-8 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 space-y-6">
          {/* Principal */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">Borrowing Amount ($)</label>
              <input 
                type="number" 
                value={principal} 
                onChange={(e) => setPrincipal(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-32 text-right px-2.5 py-1 text-sm font-bold border border-slate-200 dark:border-slate-800 rounded bg-transparent focus:outline-none"
              />
            </div>
            <input 
              type="range" 
              min="50000" 
              max="10000000" 
              step="50000"
              value={principal} 
              onChange={(e) => setPrincipal(parseFloat(e.target.value))}
              className="w-full accent-violet-600 cursor-pointer"
            />
          </div>

          {/* Interest */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">Interest Rate (% p.a.)</label>
              <input 
                type="number" 
                step="0.1"
                value={interestRate} 
                onChange={(e) => setInterestRate(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-20 text-right px-2.5 py-1 text-sm font-bold border border-slate-200 dark:border-slate-800 rounded bg-transparent focus:outline-none"
              />
            </div>
            <input 
              type="range" 
              min="5" 
              max="20" 
              step="0.1"
              value={interestRate} 
              onChange={(e) => setInterestRate(parseFloat(e.target.value))}
              className="w-full accent-violet-600 cursor-pointer"
            />
          </div>

          {/* Tenure */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">Tenure (Months)</label>
              <input 
                type="number" 
                value={tenure} 
                onChange={(e) => setTenure(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-20 text-right px-2.5 py-1 text-sm font-bold border border-slate-200 dark:border-slate-800 rounded bg-transparent focus:outline-none"
              />
            </div>
            <input 
              type="range" 
              min="12" 
              max="360" 
              step="12"
              value={tenure} 
              onChange={(e) => setTenure(parseInt(e.target.value))}
              className="w-full accent-violet-600 cursor-pointer"
            />
          </div>
        </div>

        {/* Breakdown Summary Charts */}
        <div className="glass-card p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 space-y-6">
          <h3 className="font-semibold text-xs uppercase text-slate-400 tracking-wider">Estimated Costs</h3>
          <div className="space-y-4">
            <div>
              <p className="text-xs text-slate-400">Monthly Installment</p>
              <h4 className="text-2xl font-bold mt-0.5 text-violet-600 dark:text-violet-400">${emi.toLocaleString()}</h4>
            </div>
            <div className="h-40 flex items-center justify-center">
              <Doughnut 
                data={{
                  labels: ['Principal', 'Interest Component'],
                  datasets: [{
                    data: [principal, totalInterest],
                    backgroundColor: ['#6d28d9', '#d97706'],
                    borderWidth: 0,
                  }]
                }}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } }
                }}
              />
            </div>
            <span className="block w-full h-px bg-slate-200 dark:bg-slate-800" />
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Total Interest</span>
                <span className="font-semibold">${totalInterest.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Total Repayable</span>
                <span className="font-bold text-slate-900 dark:text-white">${totalPayment.toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Amortization Table preview */}
      <div className="glass-card p-6 md:p-8 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 space-y-4">
        <div>
          <h3 className="font-display font-bold text-lg">Amortization Table Preview</h3>
          <p className="text-xs text-slate-400 mt-0.5">Showing the first 12 monthly installments</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200/50 dark:border-slate-800/50 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <th className="px-4 py-3">Installment</th>
                <th className="px-4 py-3">EMI Amount</th>
                <th className="px-4 py-3">Principal paid</th>
                <th className="px-4 py-3">Interest paid</th>
                <th className="px-4 py-3">Outstanding Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/40 dark:divide-slate-800/40">
              {schedule.map(row => (
                <tr key={row.month} className="hover:bg-slate-50/30 dark:hover:bg-slate-900/30">
                  <td className="px-4 py-3 font-semibold text-slate-400">Month {row.month}</td>
                  <td className="px-4 py-3 font-medium">${row.emi.toLocaleString()}</td>
                  <td className="px-4 py-3">${row.principalComp.toLocaleString()}</td>
                  <td className="px-4 py-3">${row.interestComp.toLocaleString()}</td>
                  <td className="px-4 py-3 font-mono text-xs">${row.balance.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default EMICalculator;
