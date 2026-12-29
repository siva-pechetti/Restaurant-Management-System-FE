// pages/Expenses.jsx
// Expenses and profit for the last 7, 30 or 90 days (owner and manager only):
// what was spent, on what, and what is left of the sales after paying for it.
// Only the owner can delete an expense.

import { useEffect, useState } from 'react';
import { Banknote, PiggyBank, Plus, ReceiptIndianRupee, Search, SearchX, Pencil, Trash2, Wallet } from 'lucide-react';
import {
  createExpense,
  deleteExpense,
  getExpenseSummary,
  getExpenses,
  updateExpense,
  getErrorMessage,
} from '../services/api';
import ExpenseForm from '../components/ExpenseForm';
import ConfirmDialog from '../components/ConfirmDialog';
import StatCard from '../components/StatCard';
import Message from '../components/Message';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import SkeletonRows from '../components/SkeletonRows';
import BarList from '../components/charts/BarList';
import { formatDayMonth, formatPrice, percentChange, pluralize } from '../utils/formatters';
import { EXPENSE_CATEGORIES, PAYMENT_METHODS } from '../utils/operations';
import { useAuth } from '../auth/AuthContext';

const RANGES = [
  { days: 7, label: '7 days' },
  { days: 30, label: '30 days' },
  { days: 90, label: '90 days' },
];

// How many expense rows are shown before "Show more"
const PAGE_SIZE = 25;

function Expenses() {
  const { can } = useAuth();
  const canManage = can('expenses.manage');
  const canDelete = can('expenses.delete');

  const [days, setDays] = useState(30);
  const [summary, setSummary] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [message, setMessage] = useState(null);

  const [categoryFilter, setCategoryFilter] = useState('');
  const [searchText, setSearchText] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const [showForm, setShowForm] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null); // null = recording a new expense
  const [deletingExpense, setDeletingExpense] = useState(null);

  // Load again whenever the period changes
  useEffect(() => {
    loadData(days);
  }, [days]);

  async function loadData(numberOfDays) {
    setLoading(true);
    try {
      const [summaryData, expensesData] = await Promise.all([getExpenseSummary(numberOfDays), getExpenses(numberOfDays)]);
      setSummary(summaryData);
      setExpenses(expensesData);
      setLoadError('');
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  function changeDays(numberOfDays) {
    setDays(numberOfDays);
    setVisibleCount(PAGE_SIZE);
  }

  // ---------- Filters ----------
  const search = searchText.trim().toLowerCase();
  const filteredExpenses = expenses.filter((expense) => {
    const matchesCategory = categoryFilter === '' || expense.category === categoryFilter;
    const matchesSearch =
      search === '' ||
      expense.description.toLowerCase().includes(search) ||
      (expense.paid_to || '').toLowerCase().includes(search);
    return matchesCategory && matchesSearch;
  });
  const filteredTotal = filteredExpenses.reduce((sum, expense) => sum + Number(expense.amount), 0);

  // ---------- Numbers for the summary ----------
  const ready = !loading && summary !== null;
  const margin = ready && summary.revenue > 0 ? (summary.profit / summary.revenue) * 100 : null;
  const biggest = ready && summary.by_category.length > 0 ? summary.by_category[0] : null;
  const categoryRows = ready
    ? summary.by_category.map((row) => ({
        key: row.category,
        label: row.category,
        value: row.total,
        display: formatPrice(row.total),
        sub: summary.total > 0 ? `${((row.total / summary.total) * 100).toFixed(0)}%` : '',
      }))
    : [];

  // ---------- Add / Edit / Delete ----------

  function handleAddClick() {
    setEditingExpense(null);
    setShowForm(true);
  }

  function handleEditClick(expense) {
    setEditingExpense(expense);
    setShowForm(true);
  }

  function closeForm() {
    setEditingExpense(null);
    setShowForm(false);
  }

  async function handleSave(formData) {
    try {
      const result = editingExpense ? await updateExpense(editingExpense.id, formData) : await createExpense(formData);
      setMessage({ type: 'success', text: result.message });
      closeForm();
      loadData(days);
    } catch (error) {
      setMessage({ type: 'error', text: getErrorMessage(error) });
    }
  }

  async function handleDelete() {
    try {
      const result = await deleteExpense(deletingExpense.id);
      setMessage({ type: 'success', text: result.message });
      loadData(days);
    } catch (error) {
      setMessage({ type: 'error', text: getErrorMessage(error) });
    }
    setDeletingExpense(null);
  }

  return (
    <div className="page">
      <Message message={message} onClose={() => setMessage(null)} />

      {showForm && (
        <ExpenseForm
          key={editingExpense ? editingExpense.id : 'new'}
          initialData={editingExpense}
          onSubmit={handleSave}
          onCancel={closeForm}
        />
      )}

      {deletingExpense && (
        <ConfirmDialog
          title="Delete this expense?"
          message={`"${deletingExpense.description}" (${formatPrice(deletingExpense.amount)}) will be removed and no longer count towards your expenses.`}
          note={deletingExpense.from_stock ? 'This expense came from a stock purchase. The stock itself is not changed.' : null}
          confirmLabel="Delete expense"
          onConfirm={handleDelete}
          onCancel={() => setDeletingExpense(null)}
        />
      )}

      <div className="section-head">
        <div>
          <h2 className="section-title">Expenses and profit</h2>
          <p className="section-subtitle">
            Sales minus expenses for the last {days} days · compared with the {days} days before
          </p>
        </div>
        <div className="section-head-actions">
          <div className="segmented" role="group" aria-label="Period">
            {RANGES.map((range) => (
              <button
                key={range.days}
                type="button"
                className={days === range.days ? 'segmented-option active' : 'segmented-option'}
                aria-pressed={days === range.days}
                onClick={() => changeDays(range.days)}
              >
                {range.label}
              </button>
            ))}
          </div>
          {canManage && (
            <button type="button" className="btn btn-primary" onClick={handleAddClick}>
              <Plus size={18} aria-hidden="true" />
              Record expense
            </button>
          )}
        </div>
      </div>

      {loadError ? (
        <div className="card card-padded">
          <ErrorState message={loadError} onRetry={() => loadData(days)} />
        </div>
      ) : (
        <>
          <section className="stats-grid" aria-label="Expense summary">
            <StatCard
              label="Sales"
              value={ready ? formatPrice(summary.revenue) : ''}
              icon={Banknote}
              hint="orders, incl. GST"
              loading={!ready}
            />
            <StatCard
              label="Expenses"
              value={ready ? formatPrice(summary.total) : ''}
              icon={Wallet}
              change={ready ? percentChange(summary.total, summary.previous_total) : null}
              upIsGood={false}
              hint={`vs previous ${days} days`}
              loading={!ready}
            />
            <StatCard
              label="Profit"
              value={ready ? formatPrice(summary.profit) : ''}
              icon={PiggyBank}
              hint={margin !== null ? `${margin.toFixed(1)}% of sales` : 'no sales in this period'}
              loading={!ready}
            />
            <StatCard
              label="Biggest cost"
              value={biggest ? biggest.category : ready ? '—' : ''}
              icon={ReceiptIndianRupee}
              hint={biggest ? `${formatPrice(biggest.total)} · ${pluralize(biggest.count, 'payment', 'payments')}` : ''}
              loading={!ready}
            />
          </section>

          <div className="grid-2-1">
            {/* ---------- The list of expenses ---------- */}
            <section className="card" aria-labelledby="expense-list-title">
              <div className="card-head">
                <div>
                  <h2 className="card-title" id="expense-list-title">Expenses</h2>
                  <p className="card-subtitle">
                    {ready
                      ? `${pluralize(filteredExpenses.length, 'expense', 'expenses')} · ${formatPrice(filteredTotal)}`
                      : 'Every payment in this period'}
                  </p>
                </div>
              </div>

              <div className="toolbar">
                <div className="search-field">
                  <Search className="search-field-icon" size={16} aria-hidden="true" />
                  <label htmlFor="expense-search" className="sr-only">Search expenses</label>
                  <input
                    id="expense-search"
                    type="text"
                    value={searchText}
                    onChange={(event) => setSearchText(event.target.value)}
                    placeholder="Description or paid to"
                  />
                </div>
                <div className="toolbar-select">
                  <label htmlFor="expense-category-filter" className="sr-only">Category</label>
                  <select
                    id="expense-category-filter"
                    value={categoryFilter}
                    onChange={(event) => setCategoryFilter(event.target.value)}
                  >
                    <option value="">All categories</option>
                    {EXPENSE_CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {!ready && (
                <div className="card-body">
                  <SkeletonRows count={6} />
                </div>
              )}

              {ready && filteredExpenses.length === 0 && (
                <div className="card-body">
                  <EmptyState
                    icon={expenses.length === 0 ? Wallet : SearchX}
                    title={expenses.length === 0 ? 'No expenses in this period' : 'No expenses match'}
                    text={expenses.length === 0 ? 'Recorded expenses appear here.' : 'Try another category or search.'}
                  />
                </div>
              )}

              {ready && filteredExpenses.length > 0 && (
                <>
                  <div className="table-wrapper">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Expense</th>
                          <th className="hide-mobile">Paid by</th>
                          <th className="num">Amount</th>
                          {(canManage || canDelete) && <th className="num">Actions</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {filteredExpenses.slice(0, visibleCount).map((expense) => (
                          <tr key={expense.id}>
                            <td className="cell-nowrap">{formatDayMonth(expense.expense_date)}</td>
                            <td>
                              <div className="dish-text">
                                <span className="dish-name">{expense.description}</span>
                                <span className="dish-meta">
                                  {expense.category}
                                  {expense.paid_to && ` · ${expense.paid_to}`}
                                  {expense.from_stock && ' · from stock purchase'}
                                </span>
                              </div>
                            </td>
                            <td className="hide-mobile">{PAYMENT_METHODS[expense.payment_method]}</td>
                            <td className="num cell-strong">{formatPrice(expense.amount)}</td>
                            {(canManage || canDelete) && (
                              <td className="num">
                                <div className="row-actions">
                                  {canManage && (
                                    <button
                                      type="button"
                                      className="icon-button"
                                      onClick={() => handleEditClick(expense)}
                                      aria-label={`Edit ${expense.description}`}
                                      title="Edit"
                                    >
                                      <Pencil size={16} />
                                    </button>
                                  )}
                                  {canDelete && (
                                    <button
                                      type="button"
                                      className="icon-button icon-button-danger"
                                      onClick={() => setDeletingExpense(expense)}
                                      aria-label={`Delete ${expense.description}`}
                                      title="Delete"
                                    >
                                      <Trash2 size={16} />
                                    </button>
                                  )}
                                </div>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {filteredExpenses.length > visibleCount && (
                    <div className="show-more">
                      <button type="button" className="btn btn-secondary" onClick={() => setVisibleCount(visibleCount + PAGE_SIZE)}>
                        Show more ({filteredExpenses.length - visibleCount} left)
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>

            {/* ---------- Spending per category ---------- */}
            <section className="card" aria-labelledby="expense-categories-title">
              <div className="card-head">
                <div>
                  <h2 className="card-title" id="expense-categories-title">Where the money goes</h2>
                  <p className="card-subtitle">Expenses per category · share of the total</p>
                </div>
              </div>
              <div className="card-body">
                {!ready && <SkeletonRows count={5} />}
                {ready && categoryRows.length === 0 && (
                  <EmptyState icon={Wallet} title="Nothing spent yet" text="Expenses per category appear here." />
                )}
                {ready && categoryRows.length > 0 && <BarList rows={categoryRows} />}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}

export default Expenses;
