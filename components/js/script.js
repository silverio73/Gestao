        // Configurações iniciais
        let products = [];
        let editIndex = -1;
        let currentSection = 'dashboard';
        let touchStartX = 0;
        let touchStartY = 0;

        // Inicialização
        document.addEventListener('DOMContentLoaded', function() {
            initApp();
            setupEventListeners();
            loadProducts();
            updateUI();
            updateTime();
            
            // Atualizar hora a cada minuto
            setInterval(updateTime, 60000);
        });

        // Inicializar aplicativo
        function initApp() {
            // Carregar dados salvos
            const savedProducts = localStorage.getItem('mobileProductManager');
            if (savedProducts) {
                products = JSON.parse(savedProducts);
            }
            
            // Inicializar animações
            animateElements();
        }

        // Configurar event listeners
        function setupEventListeners() {
            // Navegação
            document.querySelectorAll('.nav-item').forEach(item => {
                item.addEventListener('click', function(e) {
                    e.preventDefault();
                    const section = this.getAttribute('data-section');
                    navigateTo(section);
                });
            });

            // Cards de ação rápida
            document.getElementById('add-product-btn').addEventListener('click', () => navigateTo('add'));
            document.getElementById('quick-sale-btn').addEventListener('click', showQuickSaleModal);
            document.getElementById('reports-btn').addEventListener('click', showReports);
            document.getElementById('export-btn').addEventListener('click', exportData);

            // Formulário de produto
            document.getElementById('product-form').addEventListener('submit', handleProductSubmit);

            // Modal
            document.getElementById('modal-cancel').addEventListener('click', closeModal);
            document.getElementById('modal-confirm').addEventListener('click', handleModalConfirm);

            // Cards de resumo
            document.querySelectorAll('.summary-card').forEach(card => {
                card.addEventListener('click', function() {
                    const summaryType = this.getAttribute('data-summary');
                    highlightSummaryCard(this);
                    showSummaryDetails(summaryType);
                });
            });

            // Gestos de swipe
            setupSwipeGestures();
        }

        // Navegação entre seções
        function navigateTo(section) {
            // Atualizar navegação
            document.querySelectorAll('.nav-item').forEach(item => {
                item.classList.remove('active');
            });
            document.querySelector(`.nav-item[data-section="${section}"]`).classList.add('active');
            
            // Atualizar conteúdo
            document.querySelectorAll('.content-section').forEach(sec => {
                sec.classList.remove('active');
            });
            document.getElementById(`${section}-section`).classList.add('active');
            
            // Atualizar seção atual
            currentSection = section;
            
            // Animar transição
            animateSectionTransition(section);
        }

        // Animar transição entre seções
        function animateSectionTransition(section) {
            const sectionEl = document.getElementById(`${section}-section`);
            sectionEl.style.animation = 'none';
            setTimeout(() => {
                sectionEl.style.animation = 'slideUp 0.4s ease';
            }, 10);
        }

        // Destacar card de resumo
        function highlightSummaryCard(card) {
            document.querySelectorAll('.summary-card').forEach(c => {
                c.classList.remove('active');
            });
            card.classList.add('active');
            
            // Animar card
            card.style.transform = 'scale(0.95)';
            setTimeout(() => {
                card.style.transform = 'scale(1)';
            }, 150);
        }

        // Mostrar detalhes do resumo
        function showSummaryDetails(type) {
            let message = '';
            let icon = '';
            
            switch(type) {
                case 'revenue':
                    message = `Receita total: ${formatCurrency(calculateTotalRevenue())}`;
                    icon = '💰';
                    break;
                case 'profit':
                    message = `Lucro total: ${formatCurrency(calculateTotalProfit())}`;
                    icon = '🏆';
                    break;
                case 'cost':
                    message = `Custo total: ${formatCurrency(calculateTotalCost())}`;
                    icon = '💸';
                    break;
                case 'products':
                    message = `Total de produtos: ${products.length}`;
                    icon = '📦';
                    break;
            }
            
            showToast(message, 'info', icon);
        }

        // Manipular envio do formulário
        function handleProductSubmit(e) {
            e.preventDefault();
            
            // Obter valores
            const name = document.getElementById('product-name').value;
            const cost = parseFloat(document.getElementById('product-cost').value);
            const price = parseFloat(document.getElementById('product-price').value);
            const quantity = parseInt(document.getElementById('product-quantity').value);
            const category = document.getElementById('product-category').value;
            
            // Validar
            if (price <= cost) {
                showToast('O preço deve ser maior que o custo!', 'error', '⚠️');
                document.getElementById('product-price').style.animation = 'shake 0.5s';
                setTimeout(() => {
                    document.getElementById('product-price').style.animation = '';
                }, 500);
                return;
            }
            
            // Calcular valores
            const profit = price - cost;
            const totalProfit = profit * quantity;
            const totalRevenue = price * quantity;
            const totalCost = cost * quantity;
            
            // Criar produto
            const product = {
                id: Date.now(),
                name,
                cost,
                price,
                quantity,
                category,
                profit,
                totalProfit,
                totalRevenue,
                totalCost,
                createdAt: new Date().toISOString()
            };
            
            // Adicionar ou editar
            if (editIndex === -1) {
                products.push(product);
                showToast('Produto adicionado com sucesso!', 'success', '✅');
            } else {
                products[editIndex] = product;
                editIndex = -1;
                showToast('Produto atualizado com sucesso!', 'success', '✅');
            }
            
            // Salvar e atualizar
            saveProducts();
            updateUI();
            
            // Limpar formulário
            document.getElementById('product-form').reset();
            
            // Navegar para produtos
            setTimeout(() => navigateTo('products'), 500);
        }

        // Editar produto
        function editProduct(index) {
            const product = products[index];
            
            // Preencher formulário
            document.getElementById('product-name').value = product.name;
            document.getElementById('product-cost').value = product.cost;
            document.getElementById('product-price').value = product.price;
            document.getElementById('product-quantity').value = product.quantity;
            document.getElementById('product-category').value = product.category;
            
            // Definir modo edição
            editIndex = index;
            
            // Navegar para adicionar
            navigateTo('add');
            
            // Rolar para o topo
            window.scrollTo({ top: 0, behavior: 'smooth' });
            
            showToast('Editando produto...', 'info', '✏️');
        }

        // Excluir produto
        function deleteProduct(index) {
            showConfirmModal(
                'Excluir Produto',
                `Tem certeza que deseja excluir "${products[index].name}"?`,
                'fas fa-trash',
                () => {
                    products.splice(index, 1);
                    saveProducts();
                    updateUI();
                    showToast('Produto excluído!', 'success', '🗑️');
                }
            );
        }

        // Atualizar interface
        function updateUI() {
            // Atualizar resumo
            document.getElementById('total-revenue').textContent = formatCurrency(calculateTotalRevenue());
            document.getElementById('total-profit').textContent = formatCurrency(calculateTotalProfit());
            document.getElementById('total-cost').textContent = formatCurrency(calculateTotalCost());
            document.getElementById('total-products').textContent = products.length;
            
            // Animar valores
            animateValueUpdate();
            
            // Atualizar lista de produtos
            updateProductsList();
            
            // Atualizar produtos recentes
            updateRecentProducts();
            
            // Atualizar estatísticas
            updateStats();
        }

        // Atualizar lista de produtos
        function updateProductsList() {
            const container = document.getElementById('products-list');
            
            if (products.length === 0) {
                container.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-icon">
                            <i class="fas fa-box-open"></i>
                        </div>
                        <h3 class="empty-title">Nenhum produto</h3>
                        <p class="empty-desc">Adicione seu primeiro produto!</p>
                        <button class="action-btn modal-btn-primary" onclick="navigateTo('add')" style="padding: 16px 30px; font-size: 1rem;">
                            <i class="fas fa-plus"></i> Adicionar Produto
                        </button>
                    </div>
                `;
                return;
            }
            
            container.innerHTML = '';
            
            // Ordenar por data (mais recentes primeiro)
            const sortedProducts = [...products].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            
            sortedProducts.forEach((product, index) => {
                const originalIndex = products.findIndex(p => p.id === product.id);
                const productEl = document.createElement('div');
                productEl.className = 'product-card';
                productEl.innerHTML = `
                    <div class="product-header">
                        <h3 class="product-name">${product.name}</h3>
                        <span class="product-category">${getCategoryName(product.category)}</span>
                    </div>
                    <div class="product-stats">
                        <div class="stat-item">
                            <span class="stat-label">Custo Unitário</span>
                            <span class="stat-value">${formatCurrency(product.cost)}</span>
                        </div>
                        <div class="stat-item">
                            <span class="stat-label">Preço</span>
                            <span class="stat-value">${formatCurrency(product.price)}</span>
                        </div>
                        <div class="stat-item">
                            <span class="stat-label">Lucro Unitário</span>
                            <span class="stat-value ${product.profit >= 0 ? 'profit-positive' : 'profit-negative'}">
                                ${formatCurrency(product.profit)}
                            </span>
                        </div>
                        <div class="stat-item">
                            <span class="stat-label">Quantidade</span>
                            <span class="stat-value">${product.quantity}</span>
                        </div>
                    </div>
                    <div class="product-actions">
                        <button class="action-btn btn-edit" onclick="editProduct(${originalIndex})">
                            <i class="fas fa-edit"></i> Editar
                        </button>
                        <button class="action-btn btn-delete" onclick="deleteProduct(${originalIndex})">
                            <i class="fas fa-trash"></i> Excluir
                        </button>
                    </div>
                `;
                container.appendChild(productEl);
            });
        }

        // Atualizar produtos recentes
        function updateRecentProducts() {
            const container = document.getElementById('recent-products-list');
            const recent = [...products]
                .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
                .slice(0, 3);
            
            if (recent.length === 0) {
                container.innerHTML = '<p style="color: var(--gray); text-align: center; padding: 30px;">Adicione produtos para ver aqui</p>';
                return;
            }
            
            container.innerHTML = '';
            recent.forEach(product => {
                const el = document.createElement('div');
                el.className = 'product-card';
                el.style.marginBottom = '15px';
                el.style.padding = '15px';
                el.innerHTML = `
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <div>
                            <h4 style="font-weight: 700; margin-bottom: 5px;">${product.name}</h4>
                            <p style="color: var(--gray); font-size: 0.9rem;">${getCategoryName(product.category)} • ${product.quantity} un.</p>
                        </div>
                        <div style="text-align: right;">
                            <div style="font-weight: 800; color: var(--primary);">${formatCurrency(product.price)}</div>
                            <div style="font-size: 0.85rem; color: ${product.profit >= 0 ? 'var(--secondary)' : 'var(--danger)'}">
                                ${product.profit >= 0 ? '+' : ''}${formatCurrency(product.profit)}
                            </div>
                        </div>
                    </div>
                `;
                container.appendChild(el);
            });
        }

        // Atualizar estatísticas
        function updateStats() {
            const container = document.getElementById('stats-content');
            
            if (products.length === 0) {
                container.innerHTML = '<p style="color: var(--gray); text-align: center; padding: 30px;">Adicione produtos para ver estatísticas</p>';
                return;
            }
            
            // Calcular estatísticas
            const totalProducts = products.length;
            const totalValue = calculateTotalRevenue();
            const avgProfit = calculateTotalProfit() / totalProducts;
            const bestProduct = [...products].sort((a, b) => b.totalProfit - a.totalProfit)[0];
            const categories = {};
            products.forEach(p => {
                categories[p.category] = (categories[p.category] || 0) + 1;
            });
            
            container.innerHTML = `
                <div style="display: grid; gap: 20px;">
                    <div class="stat-item" style="text-align: center; padding: 25px;">
                        <div class="stat-label">Valor Total em Estoque</div>
                        <div class="stat-value" style="font-size: 2rem;">${formatCurrency(totalValue)}</div>
                    </div>
                    
                    <div class="form-row">
                        <div class="stat-item">
                            <div class="stat-label">Produtos Cadastrados</div>
                            <div class="stat-value">${totalProducts}</div>
                        </div>
                        <div class="stat-item">
                            <div class="stat-label">Lucro Médio</div>
                            <div class="stat-value">${formatCurrency(avgProfit)}</div>
                        </div>
                    </div>
                    
                    <div class="stat-item">
                        <div class="stat-label">Produto Mais Rentável</div>
                        <div class="stat-value" style="color: var(--secondary);">${bestProduct.name}</div>
                        <div style="color: var(--gray); font-size: 0.9rem; margin-top: 5px;">
                            Lucro: ${formatCurrency(bestProduct.totalProfit)}
                        </div>
                    </div>
                    
                    <div class="stat-item">
                        <div class="stat-label">Distribuição por Categoria</div>
                        <div style="margin-top: 10px;">
                            ${Object.entries(categories).map(([cat, count]) => `
                                <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                                    <span>${getCategoryName(cat)}</span>
                                    <span style="font-weight: 700;">${count}</span>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                </div>
            `;
        }

        // Funções auxiliares
        function calculateTotalRevenue() {
            return products.reduce((sum, p) => sum + p.totalRevenue, 0);
        }

        function calculateTotalProfit() {
            return products.reduce((sum, p) => sum + p.totalProfit, 0);
        }

        function calculateTotalCost() {
            return products.reduce((sum, p) => sum + p.totalCost, 0);
        }

        function formatCurrency(value) {
            return new Intl.NumberFormat('pt-BR', {
                style: 'currency',
                currency: 'BRL'
            }).format(value);
        }

        function getCategoryName(category) {
            const names = {
                'vestuario': 'Vestuário',
                'eletronicos': 'Eletrônicos',
                'alimentos': 'Alimentos',
                'moveis': 'Móveis',
                'outros': 'Outros'
            };
            return names[category] || category;
        }

        // Sistema de notificações
        function showToast(message, type = 'info', icon = 'ℹ️') {
            const toast = document.getElementById('toast');
            const toastIcon = document.getElementById('toast-icon');
            const toastMessage = document.getElementById('toast-message');
            
            // Configurar tipo
            toast.className = 'toast';
            toast.classList.add(type);
            
            // Configurar conteúdo
            toastIcon.innerHTML = `<i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>`;
            toastMessage.textContent = message;
            
            // Mostrar toast
            setTimeout(() => toast.classList.add('show'), 10);
            
            // Esconder após 3 segundos
            setTimeout(() => toast.classList.remove('show'), 3000);
        }

        // Sistema de modal
        let modalCallback = null;

        function showConfirmModal(title, message, icon, callback) {
            document.getElementById('modal-title').textContent = title;
            document.getElementById('modal-body').textContent = message;
            document.getElementById('modal-icon').innerHTML = `<i class="${icon}"></i>`;
            modalCallback = callback;
            document.getElementById('confirm-modal').classList.add('active');
        }

        function closeModal() {
            document.getElementById('confirm-modal').classList.remove('active');
            modalCallback = null;
        }

        function handleModalConfirm() {
            if (modalCallback) modalCallback();
            closeModal();
        }

        // Venda rápida
        function showQuickSaleModal() {
            if (products.length === 0) {
                showToast('Adicione produtos primeiro!', 'error', '⚠️');
                return;
            }
            
            showConfirmModal(
                'Venda Rápida',
                'Registrar venda de 1 unidade do produto mais recente?',
                'fas fa-shopping-cart',
                () => {
                    const recentProduct = [...products].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];
                    if (recentProduct.quantity > 0) {
                        recentProduct.quantity -= 1;
                        saveProducts();
                        updateUI();
                        showToast('Venda registrada!', 'success', '💰');
                    } else {
                        showToast('Produto sem estoque!', 'error', '⚠️');
                    }
                }
            );
        }

        // Relatórios
        function showReports() {
            navigateTo('stats');
        }

        // Exportar dados
        function exportData() {
            if (products.length === 0) {
                showToast('Nenhum dado para exportar!', 'error', '⚠️');
                return;
            }
            
            const dataStr = JSON.stringify(products, null, 2);
            const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
            const exportFileDefaultName = 'produtos.json';
            
            const linkElement = document.createElement('a');
            linkElement.setAttribute('href', dataUri);
            linkElement.setAttribute('download', exportFileDefaultName);
            linkElement.click();
            
            showToast('Dados exportados com sucesso!', 'success', '📥');
        }

        // Salvar produtos
        function saveProducts() {
            localStorage.setItem('mobileProductManager', JSON.stringify(products));
        }

        // Animar elementos
        function animateElements() {
            // Animar cards de resumo sequencialmente
            const cards = document.querySelectorAll('.summary-card');
            cards.forEach((card, i) => {
                setTimeout(() => {
                    card.style.opacity = '1';
                    card.style.transform = 'translateY(0)';
                }, i * 100);
            });
        }

        // Animar atualização de valores
        function animateValueUpdate() {
            const values = document.querySelectorAll('.summary-value');
            values.forEach(value => {
                value.style.transform = 'scale(1.2)';
                setTimeout(() => {
                    value.style.transform = 'scale(1)';
                }, 300);
            });
        }

        // Atualizar hora
        function updateTime() {
            const now = new Date();
            const timeStr = now.toLocaleTimeString('pt-BR', { 
                hour: '2-digit', 
                minute: '2-digit',
                hour12: false 
            });
            document.getElementById('current-time').textContent = timeStr;
        }

        // Configurar gestos de swipe
        function setupSwipeGestures() {
            const swipeArea = document.getElementById('swipe-area');
            
            swipeArea.addEventListener('touchstart', (e) => {
                touchStartX = e.touches[0].clientX;
                touchStartY = e.touches[0].clientY;
            }, { passive: true });
            
            swipeArea.addEventListener('touchend', (e) => {
                const touchEndX = e.changedTouches[0].clientX;
                const touchEndY = e.changedTouches[0].clientY;
                
                const diffX = touchStartX - touchEndX;
                const diffY = touchStartY - touchEndY;
                
                // Ignorar se for rolagem vertical
                if (Math.abs(diffY) > Math.abs(diffX)) return;
                
                // Swipe para a direita (> 50px)
                if (diffX > 50) {
                    navigateNext();
                }
                // Swipe para a esquerda (> 50px)
                else if (diffX < -50) {
                    navigatePrev();
                }
            }, { passive: true });
        }

        // Navegação por swipe
        function navigateNext() {
            const sections = ['dashboard', 'products', 'add', 'stats'];
            const currentIndex = sections.indexOf(currentSection);
            const nextIndex = (currentIndex + 1) % sections.length;
            navigateTo(sections[nextIndex]);
        }

        function navigatePrev() {
            const sections = ['dashboard', 'products', 'add', 'stats'];
            const currentIndex = sections.indexOf(currentSection);
            const prevIndex = (currentIndex - 1 + sections.length) % sections.length;
            navigateTo(sections[prevIndex]);
        }

        // Animações iniciais
        setTimeout(() => {
            document.body.style.opacity = '1';
            showToast('Bem-vindo ao Gestor de Vendas! 👋', 'info');
        }, 500);