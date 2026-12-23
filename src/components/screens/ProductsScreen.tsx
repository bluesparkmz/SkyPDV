import { useEffect, useMemo, useRef, useState } from "react";
import {
  Add24Regular,
  ArrowUpload24Regular,
  ArrowDownload24Regular,
  Box24Regular,
  BrainCircuit24Regular,
  CheckmarkSquare24Regular,
  Delete24Regular,
  Edit24Regular,
  Filter24Regular,
  Food24Regular,
  Grid24Regular,
  MoreVertical24Regular,
  Print24Regular,
  Search24Regular,
  ChartMultiple24Regular,
} from "@fluentui/react-icons";
import type { DrawerProps } from "@fluentui/react-components";
import {
  Hamburger,
  NavDrawer,
  NavDrawerBody,
  NavDrawerHeader,
  NavItem,
  NavSectionHeader,
  makeStyles,
  tokens,
  useRestoreFocusTarget,
} from "@fluentui/react-components";
import { toast } from "sonner";

import { AdoptProductDialog } from "@/components/AdoptProductDialog";
import { BulkImportDialog } from "@/components/BulkImportDialog";
import { DeleteProductDialog } from "@/components/DeleteProductDialog";
import { ProductDialog } from "@/components/ProductDialog";
import { ProductImage } from "@/components/ProductImage";
import { StockOperationDialog } from "@/components/StockOperationDialog";
import { SupplyProductDialog } from "@/components/SupplyProductDialog";
import { useCategories } from "@/hooks/useCategories";
import { useIsMobile } from "@/hooks/use-mobile";
import { useCreateProduct, useDeleteProduct, useProducts, useUpdateProduct } from "@/hooks/useProducts";
import { categoriesApi, dashboardApi, Product } from "@/services/api";
import { Skeleton } from "@/components/ui/skeleton";

const DEFAULT_EMOJI = "📦";

type ProductView = "all" | "tracked" | "untracked" | "fastfood";

const useStyles = makeStyles({
  root: {
    overflow: "hidden",
    display: "flex",
    flex: 1,
    minHeight: 0,
  },
  nav: {
    minWidth: "250px",
  },
  content: {
    flex: 1,
    minWidth: 0,
    display: "flex",
  },
  drawerContent: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalS,
    height: "100%",
  },
});

export function ProductsScreen() {
  const styles = useStyles();
  const isMobile = useIsMobile();
  const drawerType: Required<DrawerProps>["type"] = isMobile ? "overlay" : "inline";
  const [isNavOpen, setIsNavOpen] = useState(false);
  const restoreFocusTargetAttributes = useRestoreFocusTarget();

  const [activeView, setActiveView] = useState<ProductView>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isAdoptDialogOpen, setIsAdoptDialogOpen] = useState(false);
  const [isBulkImportOpen, setIsBulkImportOpen] = useState(false);
  const [isSupplyDialogOpen, setIsSupplyDialogOpen] = useState(false);
  const [isStockAdjustOpen, setIsStockAdjustOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedProductIds, setSelectedProductIds] = useState<number[]>([]);
  const [bulkAction, setBulkAction] = useState<"delete" | "disable-stock" | "enable-stock" | "move" | "">("");
  const [bulkCategory, setBulkCategory] = useState("all");
  const [isRunningBulkAction, setIsRunningBulkAction] = useState(false);
  const [exportingPdf, setExportingPdf] = useState<string | null>(null);

  // Context menu state
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; product: Product } | null>(null);
  const contextMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (contextMenuRef.current && !contextMenuRef.current.contains(e.target as Node)) {
        setContextMenu(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => { if (e.key === "Escape") setContextMenu(null); };
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleEsc);
    return () => { document.removeEventListener("mousedown", handleClick); document.removeEventListener("keydown", handleEsc); };
  }, []);

  const openContextMenu = (e: React.MouseEvent, product: Product) => {
    e.preventDefault();
    const x = Math.min(e.clientX, window.innerWidth - 185);
    const y = Math.min(e.clientY, window.innerHeight - 220);
    setContextMenu({ x, y, product });
  };

  const closeContextMenu = () => setContextMenu(null);

  const openSupplyDialog = (product: Product) => {
    setSelectedProduct(product);
    setIsSupplyDialogOpen(true);
  };

  const openStockAdjustDialog = (product: Product) => {
    setSelectedProduct(product);
    setIsStockAdjustOpen(true);
  };

  useEffect(() => {
    setIsNavOpen(!isMobile);
  }, [isMobile]);

  const { data: products = [], isLoading: productsLoading, refetch } = useProducts({
    search: searchQuery || undefined,
    category: selectedCategory !== "all" ? selectedCategory : undefined,
    limit: 1000,
  });
  const { data: inventoryProducts = [] } = useProducts({ limit: 1000 });
  const { data: categoriesList = [] } = useCategories();

  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = selectedCategory === "all" || product.category === selectedCategory;
      const matchesView =
        activeView === "all" ||
        (activeView === "tracked" && product.track_stock !== false) ||
        (activeView === "untracked" && product.track_stock === false) ||
        (activeView === "fastfood" && product.is_fastfood);

      return matchesSearch && matchesCategory && matchesView && product.is_active;
    });
  }, [products, searchQuery, selectedCategory, activeView]);

  useEffect(() => {
    setSelectedProductIds((prev) => prev.filter((id) => filteredProducts.some((product) => product.id === id)));
  }, [filteredProducts]);

  const handleSaveProduct = async (productData: {
    id?: string | number;
    name: string;
    price: number;
    category: string;
    initialStock?: number;
    initialStockLocation?: "balcao" | "armazem" | "congelado";
    image?: string;
    emoji?: string;
    is_fastfood?: boolean;
    track_stock?: boolean;
    allow_decimal_quantity?: boolean;
  }) => {
    try {
      if (productData.id) {
        await updateProduct.mutateAsync({
          id: typeof productData.id === "string" ? parseInt(productData.id, 10) : productData.id,
          data: {
            name: productData.name,
            price: productData.price.toString(),
            category: productData.category,
            emoji: productData.emoji,
            image: productData.image,
            is_fastfood: productData.is_fastfood,
            track_stock: productData.track_stock,
            allow_decimal_quantity: productData.allow_decimal_quantity,
          },
        });
      } else {
        await createProduct.mutateAsync({
          name: productData.name,
          price: productData.price.toString(),
          category: productData.category,
          emoji: productData.emoji || DEFAULT_EMOJI,
          image: productData.image,
          initial_stock: productData.track_stock === false ? "0" : (productData.initialStock || 0).toString(),
          initial_stock_location: productData.track_stock === false ? undefined : productData.initialStockLocation || "balcao",
          track_stock: productData.track_stock !== false,
          is_fastfood: productData.is_fastfood || false,
          allow_decimal_quantity: productData.allow_decimal_quantity || false,
        });
      }

      setIsDialogOpen(false);
      setSelectedProduct(null);
    } catch (error) {
      console.error("Erro ao salvar produto:", error);
    }
  };

  const handleDeleteProduct = async () => {
    if (!selectedProduct) return;

    try {
      await deleteProduct.mutateAsync(selectedProduct.id);
      setIsDeleteDialogOpen(false);
      setSelectedProduct(null);
    } catch (error) {
      console.error("Erro ao deletar produto:", error);
    }
  };

  const openEditDialog = (product: Product) => {
    setSelectedProduct(product);
    setIsDialogOpen(true);
  };

  const openDeleteDialog = (product: Product) => {
    setSelectedProduct(product);
    setIsDeleteDialogOpen(true);
  };

  const openCreateDialog = () => {
    setSelectedProduct(null);
    setIsDialogOpen(true);
  };

  // Fetch all products for StockOperationDialog and stock totals.
  const allProducts = inventoryProducts;

  const toggleProductSelection = (productId: number) => {
    setSelectedProductIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  const toggleSelectAll = () => {
    if (filteredProducts.length === 0) return;
    const visibleIds = filteredProducts.map((product) => product.id);
    const allVisibleSelected = visibleIds.every((id) => selectedProductIds.includes(id));
    setSelectedProductIds(allVisibleSelected ? [] : visibleIds);
  };

  const selectedProducts = filteredProducts.filter((product) => selectedProductIds.includes(product.id));

  const handleBulkAction = async () => {
    if (selectedProducts.length === 0 || !bulkAction) return;

    if (bulkAction === "move" && bulkCategory === "all") {
      toast.error("Selecione a categoria de destino para mover.");
      return;
    }

    setIsRunningBulkAction(true);
    try {
      for (const product of selectedProducts) {
        if (bulkAction === "delete") {
          await deleteProduct.mutateAsync(product.id);
          continue;
        }

        await updateProduct.mutateAsync({
          id: product.id,
          data: {
            name: product.name,
            price: product.price,
                  category: bulkAction === "move" ? bulkCategory : product.category,
                  emoji: product.emoji,
                  image: product.image,
                  is_fastfood: product.is_fastfood,
                  track_stock:
                    bulkAction === "disable-stock"
                      ? false
                      : bulkAction === "enable-stock"
                        ? true
                        : product.track_stock,
                },
              });
      }

      setSelectedProductIds([]);
      setBulkAction("");
      setBulkCategory("all");
      toast.success(
        bulkAction === "delete"
          ? "Produtos removidos com sucesso!"
          : bulkAction === "disable-stock"
            ? "Controle de estoque desativado nos produtos selecionados."
            : bulkAction === "enable-stock"
              ? "Controle de estoque ativado nos produtos selecionados."
            : "Produtos movidos com sucesso!"
      );
    } catch (error: any) {
      toast.error(error?.message || "Falha ao executar a ação em lote.");
    } finally {
      setIsRunningBulkAction(false);
    }
  };

  const handlePrintProducts = async () => {
    try {
      setExportingPdf("all");
      const { blob, filename } = await dashboardApi.downloadProductsPdf();
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename || "products.pdf";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.URL.revokeObjectURL(url);
    } catch (error: any) {
      toast.error(error?.message || "Falha ao gerar o PDF");
    } finally {
      setExportingPdf(null);
    }
  };

  const handlePrintCategoryProducts = async (category: string) => {
    try {
      setExportingPdf(category);
      const { blob, filename } = await categoriesApi.downloadProductsPdf(category);
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename || `produtos-${category}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.URL.revokeObjectURL(url);
    } catch (error: any) {
      toast.error(error?.message || "Falha ao gerar o PDF da categoria");
    } finally {
      setExportingPdf(null);
    }
  };

  const productForDialog = selectedProduct
    ? {
        id: selectedProduct.id.toString(),
        name: selectedProduct.name,
        price: parseFloat(selectedProduct.price),
        category: selectedProduct.category || "",
        image: selectedProduct.image || selectedProduct.emoji || DEFAULT_EMOJI,
        emoji: selectedProduct.emoji || DEFAULT_EMOJI,
        is_fastfood: selectedProduct.is_fastfood || false,
        track_stock: selectedProduct.track_stock !== false,
        allow_decimal_quantity: selectedProduct.allow_decimal_quantity ?? false,
        initialStockLocation: "balcao" as const,
      }
    : null;

  const stockSummary = useMemo(() => {
    const categories = new Map<string, { quantity: number; value: number; products: number }>();
    let totalQuantity = 0;
    let totalValue = 0;

    inventoryProducts
      .filter((product) => product.is_active && product.track_stock !== false)
      .forEach((product) => {
        const quantity = product.inventory ? Number.parseFloat(product.inventory.quantity || "0") : 0;
        const value = quantity * Number.parseFloat(product.price || "0");
        const category = product.category?.trim() || "Sem categoria";
        const current = categories.get(category) || { quantity: 0, value: 0, products: 0 };
        current.quantity += quantity;
        current.value += value;
        current.products += 1;
        categories.set(category, current);
        totalQuantity += quantity;
        totalValue += value;
      });

    return {
      totalQuantity,
      totalValue,
      categories: [...categories.entries()].sort((a, b) => b[1].value - a[1].value),
    };
  }, [inventoryProducts]);

  const formatMoney = (value: number) =>
    `${value.toLocaleString("pt-MZ", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} MT`;

  return (
    <>
    <div className={styles.root}>
      <NavDrawer
        defaultSelectedValue={activeView}
        open={isNavOpen}
        type={drawerType}
        className={styles.nav}
        onOpenChange={(_, data) => setIsNavOpen(data.open)}
        selectedValue={activeView}
      >
        <NavDrawerHeader>
          <Hamburger {...restoreFocusTargetAttributes} onClick={() => setIsNavOpen(!isNavOpen)} />
        </NavDrawerHeader>
        <NavDrawerBody>
          <div className={styles.drawerContent}>
            <NavSectionHeader>Catalogo</NavSectionHeader>
            <NavItem icon={<Grid24Regular />} value="all" onClick={() => setActiveView("all")}>Todos os produtos</NavItem>
            <NavItem icon={<Box24Regular />} value="tracked" onClick={() => setActiveView("tracked")}>Com estoque</NavItem>
            <NavItem icon={<BrainCircuit24Regular />} value="untracked" onClick={() => setActiveView("untracked")}>Sem controle</NavItem>
            <NavItem icon={<Food24Regular />} value="fastfood" onClick={() => setActiveView("fastfood")}>Fastfood</NavItem>
          </div>
        </NavDrawerBody>
      </NavDrawer>

      <div className={styles.content}>
        <div className="flex h-full flex-1 flex-col overflow-hidden">
          <div className="border-b border-border bg-background/80 px-3 py-3 backdrop-blur-md md:px-6 md:py-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <button
                  className="fluent-button px-2 md:hidden"
                  onClick={() => setIsNavOpen(true)}
                  aria-label="Abrir menu de produtos"
                >
                  <Hamburger />
                </button>
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-white md:h-10 md:w-10">
                  <Box24Regular className="h-5 w-5 md:h-6 md:w-6" />
                </div>
                <div>
                  <h1 className="text-lg font-bold text-foreground md:text-2xl">Produtos</h1>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={handlePrintProducts} className="fluent-button justify-center gap-2 px-3" title="Imprimir todos os produtos">
                  <Print24Regular className="h-5 w-5" />
                  <span className="hidden sm:inline">Imprimir todos</span>
                </button>
                <button onClick={() => setIsBulkImportOpen(true)} className="fluent-button justify-center gap-2 px-3">
                  <ArrowUpload24Regular className="h-5 w-5" />
                  <span className="hidden sm:inline">Importar CSV</span>
                </button>
                <button onClick={() => setIsAdoptDialogOpen(true)} className="fluent-button justify-center gap-2 px-3">
                  <Search24Regular className="h-5 w-5" />
                  <span className="hidden sm:inline">Usar Existente</span>
                </button>
                <button onClick={openCreateDialog} className="fluent-button fluent-button-primary justify-center gap-2 px-3">
                  <Add24Regular className="h-5 w-5" />
                  <span className="hidden sm:inline">Novo</span>
                </button>
              </div>
            </div>
          </div>

          <div className="windows-scrollbar flex-1 overflow-auto p-3 md:p-6">
            <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="fluent-card p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs text-muted-foreground md:text-sm">Saldo total disponível</p>
                  <button
                    type="button"
                    onClick={handlePrintProducts}
                    disabled={exportingPdf !== null}
                    className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-primary disabled:cursor-wait disabled:opacity-50"
                    title="Imprimir PDF de todos os produtos"
                    aria-label="Imprimir PDF de todos os produtos"
                  >
                    <Print24Regular className="h-5 w-5" />
                  </button>
                </div>
                <p className="mt-1 text-xl font-bold text-primary md:text-2xl">{formatMoney(stockSummary.totalValue)}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {stockSummary.totalQuantity.toLocaleString("pt-MZ", { maximumFractionDigits: 3 })} unidades em estoque
                </p>
              </div>
              {stockSummary.categories.map(([category, data]) => (
                <div key={category} className="fluent-card p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs text-muted-foreground md:text-sm">Saldo — {category}</p>
                    <div className="flex items-center gap-1">
                      <span className="text-xs text-muted-foreground">{data.products} prod.</span>
                      <button
                        type="button"
                        onClick={() => handlePrintCategoryProducts(category)}
                        disabled={exportingPdf !== null}
                        className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-primary disabled:cursor-wait disabled:opacity-50"
                        title={`Imprimir PDF dos produtos de ${category}`}
                        aria-label={`Imprimir PDF dos produtos de ${category}`}
                      >
                        <Print24Regular className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                  <p className="mt-1 text-xl font-bold text-primary md:text-2xl">{formatMoney(data.value)}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {data.quantity.toLocaleString("pt-MZ", { maximumFractionDigits: 3 })} unidades disponíveis
                  </p>
                </div>
              ))}
            </div>

            <div className="mb-4 flex flex-col items-stretch gap-2 md:mb-6 md:gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search24Regular className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground md:h-5 md:w-5" />
                <input
                  type="text"
                  placeholder="Buscar produtos..."
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  className="w-full rounded-lg border border-border bg-card py-2 pr-4 pl-9 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/50 md:py-2.5 md:pl-10 md:text-sm"
                />
              </div>

              <div className="flex gap-2">
                <select
                  value={selectedCategory}
                  onChange={(event) => setSelectedCategory(event.target.value)}
                  className="flex-1 rounded-lg border border-border bg-card px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 md:px-4 md:py-2.5 md:text-sm sm:flex-none"
                >
                  <option value="all">Categorias</option>
                  {categoriesList.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>

                <button className="fluent-button hidden gap-2 sm:flex">
                  <Filter24Regular className="h-5 w-5" />
                  Filtros
                </button>
              </div>
            </div>

            <div className="mb-4 flex flex-col gap-2 rounded-2xl border border-border bg-card p-3 md:mb-6 md:flex-row md:items-center md:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <button onClick={toggleSelectAll} className="fluent-button gap-2 text-xs md:text-sm">
                  <CheckmarkSquare24Regular className="h-4 w-4" />
                  {filteredProducts.length > 0 && filteredProducts.every((product) => selectedProductIds.includes(product.id))
                    ? "Limpar seleção"
                    : "Selecionar todos"}
                </button>
                <span className="text-xs text-muted-foreground md:text-sm">
                  {selectedProductIds.length} selecionado{selectedProductIds.length === 1 ? "" : "s"}
                </span>
              </div>
              <div className="flex flex-col gap-2 md:flex-row md:items-center">
                <select
                  value={bulkAction}
                  onChange={(event) => setBulkAction(event.target.value as "delete" | "disable-stock" | "enable-stock" | "move" | "")}
                  className="rounded-lg border border-border bg-card px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 md:text-sm"
                >
                  <option value="">Ação em lote</option>
                  <option value="delete">Apagar selecionados</option>
                  <option value="disable-stock">Tornar estoque off</option>
                  <option value="enable-stock">Tornar estoque on</option>
                  <option value="move">Mover categoria</option>
                </select>

                {bulkAction === "move" && (
                  <select
                    value={bulkCategory}
                    onChange={(event) => setBulkCategory(event.target.value)}
                    className="rounded-lg border border-border bg-card px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 md:text-sm"
                  >
                    <option value="all">Categoria destino</option>
                    {categoriesList.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                )}

                <button
                  onClick={handleBulkAction}
                  disabled={!bulkAction || selectedProducts.length === 0 || isRunningBulkAction}
                  className="fluent-button fluent-button-primary px-3 disabled:opacity-50"
                >
                  {isRunningBulkAction ? "Processando..." : "Aplicar"}
                </button>
              </div>
            </div>

            {productsLoading && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-label="Carregando produtos">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div key={index} className="fluent-card space-y-3 p-4">
                    <div className="flex items-center gap-3">
                      <Skeleton className="h-12 w-12 rounded-lg" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-3 w-1/2" />
                      </div>
                    </div>
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-3 w-32" />
                  </div>
                ))}
              </div>
            )}

            {!productsLoading && (
              <div className="block space-y-2 md:hidden">
                {filteredProducts.map((product) => {
                  const stock = product.inventory ? parseFloat(product.inventory.quantity) : 0;

                  return (
                    <div key={product.id} className="fluent-card p-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <input
                            type="checkbox"
                            checked={selectedProductIds.includes(product.id)}
                            onChange={() => toggleProductSelection(product.id)}
                            className="h-4 w-4 rounded border-border"
                          />
                          <ProductImage
                            emoji={product.emoji}
                            image={product.image}
                            alt={product.name}
                            size="md"
                            productName={product.name}
                            color="bg-primary/10"
                            textColor="text-primary"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-foreground">{product.name}</p>
                            <div className="mt-0.5 flex items-center gap-2">
                              <span className="text-xs font-bold text-primary">{parseFloat(product.price).toFixed(2)} MT</span>
                              {product.track_stock ? (
                                <span className="text-[10px] text-muted-foreground">• {stock.toFixed(0)} un</span>
                              ) : (
                                <span className="text-[10px] text-muted-foreground">Sem controle</span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button onClick={() => openEditDialog(product)} className="rounded-lg bg-secondary p-2 text-muted-foreground">
                            <Edit24Regular className="h-4 w-4" />
                          </button>
                          <button onClick={() => openDeleteDialog(product)} className="rounded-lg p-2 text-destructive">
                            <Delete24Regular className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {!productsLoading && (
              <div className="fluent-card hidden overflow-hidden md:block">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-secondary/50">
                      <tr>
                        <th className="p-4 text-left text-sm font-semibold text-foreground">
                          <input
                            type="checkbox"
                            checked={filteredProducts.length > 0 && filteredProducts.every((product) => selectedProductIds.includes(product.id))}
                            onChange={toggleSelectAll}
                            className="h-4 w-4 rounded border-border"
                          />
                        </th>
                        <th className="p-4 text-left text-sm font-semibold text-foreground">Produto</th>
                        <th className="p-4 text-left text-sm font-semibold text-foreground">Categoria</th>
                        <th className="p-4 text-left text-sm font-semibold text-foreground">Preco</th>
                        <th className="p-4 text-left text-sm font-semibold text-foreground">Estoque</th>
                        <th className="p-4 text-left text-sm font-semibold text-foreground">Status</th>
                        <th className="p-4 text-right text-sm font-semibold text-foreground">Acoes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProducts.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="p-8 text-center text-muted-foreground">
                            Nenhum produto encontrado
                          </td>
                        </tr>
                      ) : (
                        filteredProducts.map((product) => {
                          const stock = product.inventory ? parseFloat(product.inventory.quantity) : 0;
                          const stockStatus = stock > 20 ? "normal" : stock > 5 ? "low" : "critical";

                          return (
                            <tr
                              key={product.id}
                              className="border-t border-border transition-colors hover:bg-secondary/30 cursor-context-menu select-none"
                              onContextMenu={(e) => openContextMenu(e, product)}
                            >
                              <td className="p-4">
                                <input
                                  type="checkbox"
                                  checked={selectedProductIds.includes(product.id)}
                                  onChange={() => toggleProductSelection(product.id)}
                                  className="h-4 w-4 rounded border-border"
                                  onClick={(e) => e.stopPropagation()}
                                />
                              </td>
                              <td className="p-4">
                                <div className="flex items-center gap-3">
                                  <ProductImage
                                    emoji={product.emoji}
                                    image={product.image}
                                    alt={product.name}
                                    size="md"
                                    productName={product.name}
                                    color="bg-primary/10"
                                    textColor="text-primary"
                                  />
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-sm font-medium text-foreground">{product.name}</span>
                                    {product.allow_decimal_quantity && (
                                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 border border-amber-500/20">
                                        Kg
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td className="p-4 text-sm text-muted-foreground">{product.category || "Sem categoria"}</td>
                              <td className="p-4 text-sm font-semibold text-foreground">
                                {parseFloat(product.price).toFixed(2)} MT {product.allow_decimal_quantity ? "/Kg" : ""}
                              </td>
                              <td className="p-4 text-sm text-foreground">
                                {product.track_stock
                                  ? (product.allow_decimal_quantity ? `${stock.toFixed(3)} Kg` : `${stock.toFixed(0)} un`)
                                  : "Sem controle"}
                              </td>
                              <td className="p-4">
                                {product.track_stock ? (
                                  <span
                                    className={`rounded-full px-2 py-1 text-xs font-medium ${
                                      stockStatus === "normal"
                                        ? "bg-success/20 text-success"
                                        : stockStatus === "low"
                                          ? "bg-warning/20 text-warning"
                                          : "bg-destructive/20 text-destructive"
                                    }`}
                                  >
                                    {stockStatus === "normal" ? "Normal" : stockStatus === "low" ? "Baixo" : "Critico"}
                                  </span>
                                ) : (
                                  <span className="text-xs text-muted-foreground">Venda livre</span>
                                )}
                              </td>
                              <td className="p-4">
                                <div className="flex items-center justify-end gap-1">
                                  <button
                                    onClick={() => openEditDialog(product)}
                                    title="Editar"
                                    className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                                  >
                                    <Edit24Regular className="h-4 w-4" />
                                  </button>
                                  {product.track_stock && (
                                    <>
                                      <button
                                        onClick={() => openSupplyDialog(product)}
                                        title="Fornecer"
                                        className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
                                      >
                                        <ArrowDownload24Regular className="h-4 w-4" />
                                      </button>
                                      <button
                                        onClick={() => openStockAdjustDialog(product)}
                                        title="Ajustar Estoque"
                                        className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-warning/10 hover:text-warning"
                                      >
                                        <ChartMultiple24Regular className="h-4 w-4" />
                                      </button>
                                    </>
                                  )}
                                  <button
                                    onClick={() => openDeleteDialog(product)}
                                    title="Eliminar"
                                    className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                                  >
                                    <Delete24Regular className="h-4 w-4" />
                                  </button>
                                  <button
                                    onClick={(e) => openContextMenu(e, product)}
                                    title="Mais opções"
                                    className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                                  >
                                    <MoreVertical24Regular className="h-4 w-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
              <p className="text-center text-sm text-muted-foreground sm:text-left">
                Mostrando {filteredProducts.length} de {products.length} produtos
              </p>
              <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-xs text-muted-foreground">
                Vista atual: {activeView === "all" ? "Todos" : activeView === "tracked" ? "Com estoque" : activeView === "untracked" ? "Sem controle" : "Fastfood"}
              </div>
            </div>

            <ProductDialog
              isOpen={isDialogOpen}
              onClose={() => setIsDialogOpen(false)}
              onSave={handleSaveProduct}
              product={productForDialog}
              existingProducts={products}
              onExistingProduct={(existing) => {
                setIsDialogOpen(false);
                toast.message(`«${existing.name}» já existe — a abrir Fornecer`);
                openSupplyDialog(existing);
              }}
            />
            <DeleteProductDialog
              isOpen={isDeleteDialogOpen}
              onClose={() => setIsDeleteDialogOpen(false)}
              onConfirm={handleDeleteProduct}
              product={productForDialog}
            />
            <AdoptProductDialog open={isAdoptDialogOpen} onOpenChange={setIsAdoptDialogOpen} />
            <BulkImportDialog
              isOpen={isBulkImportOpen}
              onClose={() => setIsBulkImportOpen(false)}
              onSuccess={() => refetch()}
            />
            <SupplyProductDialog
              open={isSupplyDialogOpen}
              onOpenChange={setIsSupplyDialogOpen}
              product={selectedProduct}
              onSuccess={() => refetch()}
            />
            <StockOperationDialog
              open={isStockAdjustOpen}
              onOpenChange={setIsStockAdjustOpen}
              mode="adjustment"
              products={allProducts}
              inventoryRows={[]}
              initialProductId={selectedProduct?.id ?? null}
              onSuccess={() => refetch()}
            />
          </div>
        </div>
      </div>
    </div>

    {/* Floating Context Menu */}
    {contextMenu && (
      <div
        ref={contextMenuRef}
        style={{ position: "fixed", top: contextMenu.y, left: contextMenu.x, zIndex: 9999 }}
        className="min-w-[170px] rounded-xl border border-border bg-card shadow-2xl py-1.5 overflow-hidden"
        onContextMenu={(e) => e.preventDefault()}
      >
        {/* Product name header */}
        <div className="px-3 py-2 border-b border-border">
          <p className="text-xs font-semibold text-foreground truncate max-w-[140px]">{contextMenu.product.name}</p>
          <p className="text-[10px] text-muted-foreground mt-0.5">{parseFloat(contextMenu.product.price).toFixed(2)} MT</p>
        </div>

        <button
          className="flex w-full items-center gap-2.5 px-3 py-2 text-sm text-foreground hover:bg-secondary transition-colors"
          onClick={() => { openEditDialog(contextMenu.product); closeContextMenu(); }}
        >
          <Edit24Regular className="h-4 w-4 text-primary" />
          Editar
        </button>

        {contextMenu.product.track_stock && (
          <>
            <button
              className="flex w-full items-center gap-2.5 px-3 py-2 text-sm text-foreground hover:bg-secondary transition-colors"
              onClick={() => { openSupplyDialog(contextMenu.product); closeContextMenu(); }}
            >
              <ArrowDownload24Regular className="h-4 w-4 text-primary" />
              Fornecer
            </button>

            <button
              className="flex w-full items-center gap-2.5 px-3 py-2 text-sm text-foreground hover:bg-secondary transition-colors"
              onClick={() => { openStockAdjustDialog(contextMenu.product); closeContextMenu(); }}
            >
              <ChartMultiple24Regular className="h-4 w-4 text-warning" />
              Ajustar Estoque
            </button>
          </>
        )}

        <div className="my-1 border-t border-border" />

        <button
          className="flex w-full items-center gap-2.5 px-3 py-2 text-sm text-destructive hover:bg-destructive/10 transition-colors"
          onClick={() => { openDeleteDialog(contextMenu.product); closeContextMenu(); }}
        >
          <Delete24Regular className="h-4 w-4" />
          Eliminar
        </button>
      </div>
    )}
    </>
  );
}
