/* ================================================
   POKÉDEX CRUD — React Application
   ================================================ */

const { useState, useEffect, useRef, useCallback } = React;

/* ---------- Constants ---------- */
const POKEAPI_BASE = 'https://pokeapi.co/api/v2/pokemon';
const STORAGE_KEY = 'pokedex_crud_collection';

/* ---------- Helpers ---------- */
function loadCollection() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
}

function saveCollection(collection) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(collection));
}

function getTypeGradient(types) {
    const colorMap = {
        normal: '#a8a77a', fire: '#ee8130', water: '#6390f0', electric: '#f7d02c',
        grass: '#7ac74c', ice: '#96d9d6', fighting: '#c22e28', poison: '#a33ea1',
        ground: '#e2bf65', flying: '#a98ff3', psychic: '#f95587', bug: '#a6b91a',
        rock: '#b6a136', ghost: '#735797', dragon: '#6f35fc', dark: '#705746',
        steel: '#b7b7ce', fairy: '#d685ad'
    };
    const c1 = colorMap[types[0]] || '#6c5ce7';
    const c2 = types[1] ? (colorMap[types[1]] || c1) : c1;
    return `linear-gradient(135deg, ${c1}40, ${c2}30)`;
}

/* ==============================
   Toast Component
   ============================== */
function Toast({ toasts, onRemove }) {
    return (
        <div className="toast-container">
            {toasts.map((t) => (
                <div
                    key={t.id}
                    className={`toast toast--${t.type} ${t.exiting ? 'toast--exit' : ''}`}
                >
                    <span className="toast__icon">
                        {t.type === 'success' ? '✅' : t.type === 'error' ? '❌' : 'ℹ️'}
                    </span>
                    {t.message}
                </div>
            ))}
        </div>
    );
}

/* ==============================
   Header Component
   ============================== */
function Header() {
    return (
        <header className="header">
            <div className="header__logo">
                <div className="header__pokeball"></div>
                <h1 className="header__title">Pokédex Manager</h1>
            </div>
            <p className="header__subtitle">Gestiona tu colección de Pokémon · Busca, agrega, edita y elimina</p>
        </header>
    );
}

/* ==============================
   Pokemon Search (Create)
   ============================== */
function PokemonSearch({ onAdd, collection, showToast }) {
    const [query, setQuery] = useState('');
    const [loading, setLoading] = useState(false);
    const [shaking, setShaking] = useState(false);
    const inputRef = useRef(null);

    async function handleSearch(e) {
        e.preventDefault();
        const term = query.trim().toLowerCase();
        if (!term) return;

        // Check if already exists
        if (collection.some((p) => p.name === term || p.id === Number(term))) {
            showToast('Este Pokémon ya está en tu colección', 'error');
            setShaking(true);
            setTimeout(() => setShaking(false), 500);
            return;
        }

        setLoading(true);
        try {
            const res = await fetch(`${POKEAPI_BASE}/${term}`);
            if (!res.ok) throw new Error('No encontrado');
            const data = await res.json();

            const pokemon = {
                id: data.id,
                name: data.name,
                nickname: '',
                notes: '',
                types: data.types.map((t) => t.type.name),
                sprite: data.sprites.other['official-artwork'].front_default
                    || data.sprites.front_default,
                stats: {
                    hp: data.stats[0].base_stat,
                    atk: data.stats[1].base_stat,
                    def: data.stats[2].base_stat,
                    spAtk: data.stats[3].base_stat,
                    spDef: data.stats[4].base_stat,
                    speed: data.stats[5].base_stat,
                },
                height: data.height,
                weight: data.weight,
                addedAt: Date.now(),
            };

            onAdd(pokemon);
            setQuery('');
            showToast(`¡${data.name} agregado a tu colección!`, 'success');
            inputRef.current?.focus();
        } catch (err) {
            showToast('Pokémon no encontrado. Verifica el nombre o ID.', 'error');
            setShaking(true);
            setTimeout(() => setShaking(false), 500);
        } finally {
            setLoading(false);
        }
    }

    return (
        <section className={`search-section ${shaking ? 'shake' : ''}`}>
            <h2 className="search-section__title">
                <span>🔍</span> Buscar y Agregar Pokémon
            </h2>
            <form className="search-form" onSubmit={handleSearch}>
                <input
                    ref={inputRef}
                    className="search-form__input"
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Nombre o ID del Pokémon (ej: pikachu, 25)"
                    disabled={loading}
                    id="pokemon-search-input"
                />
                <button
                    className="btn btn--primary"
                    type="submit"
                    disabled={loading || !query.trim()}
                    id="pokemon-add-btn"
                >
                    {loading ? (
                        <>
                            <span className="spinner"></span> Buscando…
                        </>
                    ) : (
                        <>➕ Agregar</>
                    )}
                </button>
            </form>
        </section>
    );
}

/* ==============================
   Pokemon Card
   ============================== */
function PokemonCard({ pokemon, onEdit, onDelete, index }) {
    const delay = Math.min(index * 60, 600);

    return (
        <article
            className="pokemon-card"
            style={{ animationDelay: `${delay}ms` }}
            id={`pokemon-card-${pokemon.id}`}
        >
            <div
                className="pokemon-card__img-wrapper"
            >
                <div
                    className="pokemon-card__img-bg"
                    style={{ background: getTypeGradient(pokemon.types) }}
                ></div>
                <img
                    className="pokemon-card__img"
                    src={pokemon.sprite}
                    alt={pokemon.name}
                    loading="lazy"
                />
                <span className="pokemon-card__id-badge">#{String(pokemon.id).padStart(3, '0')}</span>
            </div>

            <div className="pokemon-card__body">
                <h3 className="pokemon-card__name">{pokemon.name}</h3>
                {pokemon.nickname && (
                    <p className="pokemon-card__nickname">"{pokemon.nickname}"</p>
                )}

                <div className="pokemon-card__types">
                    {pokemon.types.map((type) => (
                        <span key={type} className={`type-badge type-badge--${type}`}>
                            {type}
                        </span>
                    ))}
                </div>

                <div className="pokemon-card__stats">
                    <div className="stat">
                        <span className="stat__value">{pokemon.stats.hp}</span>
                        <span className="stat__label">HP</span>
                    </div>
                    <div className="stat">
                        <span className="stat__value">{pokemon.stats.atk}</span>
                        <span className="stat__label">ATK</span>
                    </div>
                    <div className="stat">
                        <span className="stat__value">{pokemon.stats.def}</span>
                        <span className="stat__label">DEF</span>
                    </div>
                </div>

                {pokemon.notes && (
                    <p className="pokemon-card__notes">📝 {pokemon.notes}</p>
                )}

                <div className="pokemon-card__actions">
                    <button
                        className="btn btn--ghost btn--sm"
                        onClick={() => onEdit(pokemon)}
                        id={`edit-btn-${pokemon.id}`}
                    >
                        ✏️ Editar
                    </button>
                    <button
                        className="btn btn--danger btn--sm"
                        onClick={() => onDelete(pokemon)}
                        id={`delete-btn-${pokemon.id}`}
                    >
                        🗑️ Eliminar
                    </button>
                </div>
            </div>
        </article>
    );
}

/* ==============================
   Edit Modal (Update)
   ============================== */
function EditModal({ pokemon, onSave, onClose }) {
    const [nickname, setNickname] = useState(pokemon.nickname || '');
    const [notes, setNotes] = useState(pokemon.notes || '');

    function handleSave(e) {
        e.preventDefault();
        onSave({ ...pokemon, nickname: nickname.trim(), notes: notes.trim() });
    }

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
                <button className="modal__close" onClick={onClose} id="modal-close-btn">✕</button>
                <h2 className="modal__title">✏️ Editar Pokémon</h2>

                <div className="modal__pokemon-preview">
                    <img className="modal__pokemon-img" src={pokemon.sprite} alt={pokemon.name} />
                    <div>
                        <div className="modal__pokemon-name">{pokemon.name}</div>
                        <div className="modal__pokemon-id">#{String(pokemon.id).padStart(3, '0')}</div>
                    </div>
                </div>

                <form onSubmit={handleSave}>
                    <div className="form-group">
                        <label className="form-group__label" htmlFor="edit-nickname">Apodo</label>
                        <input
                            className="form-group__input"
                            id="edit-nickname"
                            type="text"
                            value={nickname}
                            onChange={(e) => setNickname(e.target.value)}
                            placeholder="Dale un apodo a tu Pokémon"
                            maxLength={30}
                            autoFocus
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-group__label" htmlFor="edit-notes">Notas personales</label>
                        <textarea
                            className="form-group__textarea"
                            id="edit-notes"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="Agrega notas sobre este Pokémon…"
                            maxLength={200}
                        />
                    </div>

                    <div className="modal__actions">
                        <button type="button" className="btn btn--ghost" onClick={onClose}>
                            Cancelar
                        </button>
                        <button type="submit" className="btn btn--success" id="save-edit-btn">
                            💾 Guardar cambios
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

/* ==============================
   Delete Confirmation Modal
   ============================== */
function DeleteConfirm({ pokemon, onConfirm, onClose }) {
    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
                <button className="modal__close" onClick={onClose}>✕</button>

                <div className="confirm-dialog">
                    <div className="confirm-dialog__icon">⚠️</div>
                    <p className="confirm-dialog__message">
                        ¿Estás seguro de eliminar a{' '}
                        <span className="confirm-dialog__name">{pokemon.name}</span>
                        {pokemon.nickname ? ` ("${pokemon.nickname}")` : ''}?
                    </p>
                    <p className="confirm-dialog__warning">Esta acción no se puede deshacer.</p>

                    <div className="modal__actions">
                        <button className="btn btn--ghost" onClick={onClose}>
                            Cancelar
                        </button>
                        <button
                            className="btn btn--danger"
                            onClick={() => onConfirm(pokemon.id)}
                            id="confirm-delete-btn"
                        >
                            🗑️ Sí, eliminar
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

/* ==============================
   Empty State
   ============================== */
function EmptyState() {
    return (
        <div className="empty-state">
            <div className="empty-state__icon">🎒</div>
            <h3 className="empty-state__title">Tu colección está vacía</h3>
            <p className="empty-state__text">
                Busca un Pokémon por nombre o ID en la barra superior para comenzar a construir tu colección.
            </p>
        </div>
    );
}

/* ==============================
   Toolbar Component
   ============================== */
function Toolbar({ filter, onFilterChange, sort, onSortChange, count }) {
    return (
        <div className="toolbar">
            <div className="toolbar__left">
                <div className="toolbar__search-wrapper">
                    <span className="toolbar__search-icon">🔎</span>
                    <input
                        className="toolbar__filter-input"
                        type="text"
                        value={filter}
                        onChange={(e) => onFilterChange(e.target.value)}
                        placeholder="Filtrar colección…"
                        id="filter-input"
                    />
                </div>
                <span className="toolbar__count">
                    {count} Pokémon{count !== 1 ? 's' : ''}
                </span>
            </div>

            <div className="toolbar__right">
                <button
                    className={`btn btn--ghost btn--sm toolbar__sort-btn ${sort === 'id' ? 'active' : ''}`}
                    onClick={() => onSortChange('id')}
                    id="sort-id-btn"
                >
                    # ID
                </button>
                <button
                    className={`btn btn--ghost btn--sm toolbar__sort-btn ${sort === 'name' ? 'active' : ''}`}
                    onClick={() => onSortChange('name')}
                    id="sort-name-btn"
                >
                    A–Z
                </button>
                <button
                    className={`btn btn--ghost btn--sm toolbar__sort-btn ${sort === 'recent' ? 'active' : ''}`}
                    onClick={() => onSortChange('recent')}
                    id="sort-recent-btn"
                >
                    🕐 Reciente
                </button>
            </div>
        </div>
    );
}

/* ==============================
   Main App Component
   ============================== */
function App() {
    const [collection, setCollection] = useState(() => loadCollection());
    const [filter, setFilter] = useState('');
    const [sort, setSort] = useState('id');
    const [editingPokemon, setEditingPokemon] = useState(null);
    const [deletingPokemon, setDeletingPokemon] = useState(null);
    const [toasts, setToasts] = useState([]);

    // Persist to localStorage
    useEffect(() => {
        saveCollection(collection);
    }, [collection]);

    // Keyboard shortcuts
    useEffect(() => {
        function onKeyDown(e) {
            if (e.key === 'Escape') {
                setEditingPokemon(null);
                setDeletingPokemon(null);
            }
        }
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    // Toast system
    const showToast = useCallback((message, type = 'info') => {
        const id = Date.now() + Math.random();
        setToasts((prev) => [...prev, { id, message, type, exiting: false }]);

        setTimeout(() => {
            setToasts((prev) =>
                prev.map((t) => (t.id === id ? { ...t, exiting: true } : t))
            );
            setTimeout(() => {
                setToasts((prev) => prev.filter((t) => t.id !== id));
            }, 300);
        }, 3000);
    }, []);

    // CRUD handlers
    function handleAdd(pokemon) {
        setCollection((prev) => [...prev, pokemon]);
    }

    function handleUpdate(updatedPokemon) {
        setCollection((prev) =>
            prev.map((p) => (p.id === updatedPokemon.id ? updatedPokemon : p))
        );
        setEditingPokemon(null);
        showToast(`¡${updatedPokemon.name} actualizado correctamente!`, 'success');
    }

    function handleDelete(pokemonId) {
        const pokemon = collection.find((p) => p.id === pokemonId);
        setCollection((prev) => prev.filter((p) => p.id !== pokemonId));
        setDeletingPokemon(null);
        showToast(`${pokemon?.name || 'Pokémon'} eliminado de tu colección`, 'info');
    }

    // Filtering & sorting
    const processed = collection
        .filter((p) => {
            if (!filter.trim()) return true;
            const term = filter.toLowerCase();
            return (
                p.name.includes(term) ||
                (p.nickname && p.nickname.toLowerCase().includes(term)) ||
                String(p.id).includes(term) ||
                p.types.some((t) => t.includes(term))
            );
        })
        .sort((a, b) => {
            if (sort === 'name') return a.name.localeCompare(b.name);
            if (sort === 'recent') return b.addedAt - a.addedAt;
            return a.id - b.id;
        });

    return (
        <div className="app-container">
            <Header />

            <PokemonSearch
                onAdd={handleAdd}
                collection={collection}
                showToast={showToast}
            />

            {collection.length > 0 && (
                <Toolbar
                    filter={filter}
                    onFilterChange={setFilter}
                    sort={sort}
                    onSortChange={setSort}
                    count={processed.length}
                />
            )}

            {collection.length === 0 ? (
                <EmptyState />
            ) : processed.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-state__icon">🔍</div>
                    <h3 className="empty-state__title">Sin resultados</h3>
                    <p className="empty-state__text">
                        No se encontraron Pokémon que coincidan con "{filter}"
                    </p>
                </div>
            ) : (
                <div className="pokemon-grid">
                    {processed.map((pokemon, i) => (
                        <PokemonCard
                            key={pokemon.id}
                            pokemon={pokemon}
                            index={i}
                            onEdit={setEditingPokemon}
                            onDelete={setDeletingPokemon}
                        />
                    ))}
                </div>
            )}

            {editingPokemon && (
                <EditModal
                    pokemon={editingPokemon}
                    onSave={handleUpdate}
                    onClose={() => setEditingPokemon(null)}
                />
            )}

            {deletingPokemon && (
                <DeleteConfirm
                    pokemon={deletingPokemon}
                    onConfirm={handleDelete}
                    onClose={() => setDeletingPokemon(null)}
                />
            )}

            <Toast toasts={toasts} />
        </div>
    );
}

/* ---------- Mount ---------- */
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
