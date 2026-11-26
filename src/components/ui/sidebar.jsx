import { cn } from "@/lib/utils";
import React, { useState, createContext, useContext } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Menu as MenuIcon, X as XIcon } from "lucide-react";

const SidebarContext = createContext(undefined);

export const useSidebar = () => {
  const context = useContext(SidebarContext);
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider");
  }
  return context;
};

export const SidebarProvider = ({
  children,
  open: openProp,
  setOpen: setOpenProp,
  animate = true,
}) => {
  const [openState, setOpenState] = useState(false);

  const open = openProp !== undefined ? openProp : openState;
  const setOpen = setOpenProp !== undefined ? setOpenProp : setOpenState;

  return (
    <SidebarContext.Provider value={{ open, setOpen, animate }}>
      {children}
    </SidebarContext.Provider>
  );
};

export const Sidebar = ({ children, open, setOpen, animate }) => {
  return (
    <SidebarProvider open={open} setOpen={setOpen} animate={animate}>
      {children}
    </SidebarProvider>
  );
};

export const SidebarBody = (props) => {
  return (
    <>
      <DesktopSidebar {...props} />
      <MobileSidebar {...(props)} />
    </>
  );
};

export const DesktopSidebar = ({ className, children, ...props }) => {
  const { open, setOpen, animate } = useSidebar();
  return (
    <motion.div
      className={cn(
        "h-screen px-4 py-4 hidden md:flex md:flex-col bg-white/70 dark:bg-[#030813]/85 backdrop-blur-2xl border-r border-slate-900/[0.08] dark:border-white/[0.1] w-[260px] flex-shrink-0 z-30 sticky top-0 justify-between shadow-[10px_0_30px_rgba(15,23,42,0.06)] dark:shadow-[10px_0_30px_rgba(0,0,0,0.5)] transition-colors duration-300",
        className
      )}
      animate={{
        width: animate ? (open ? "260px" : "78px") : "260px",
      }}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      {...props}
    >
      {children}
    </motion.div>
  );
};

export const MobileSidebar = ({ className, children, ...props }) => {
  const { open, setOpen } = useSidebar();
  return (
    <div
      className={cn(
        "h-16 px-4 py-4 flex flex-row md:hidden items-center justify-between bg-white/80 dark:bg-[#030813]/95 border-b border-slate-900/[0.08] dark:border-white/[0.1] w-full sticky top-0 z-40 backdrop-blur-xl transition-colors duration-300"
      )}
      {...props}
    >
      <div className="flex justify-end z-20 w-full">
        <button
          onClick={() => setOpen(!open)}
          className="p-2 rounded-xl bg-slate-900/[0.05] dark:bg-white/[0.06] border border-slate-900/[0.1] dark:border-white/[0.12] text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white transition"
          aria-label="Toggle menu"
        >
          {open ? <XIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
        </button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ x: "-100%", opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: "-100%", opacity: 0 }}
            transition={{
              duration: 0.3,
              ease: "easeInOut",
            }}
            className={cn(
              "fixed h-full w-4/5 max-w-xs inset-0 bg-white/95 dark:bg-[#040b18] p-6 z-[100] flex flex-col justify-between border-r border-slate-900/[0.08] dark:border-white/[0.12] shadow-2xl backdrop-blur-2xl",
              className
            )}
          >
            <div
              className="absolute right-4 top-5 z-50 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              onClick={() => setOpen(!open)}
            >
              <XIcon className="h-6 w-6" />
            </div>
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export const SidebarLink = ({ link, className, isActive, onClick, ...props }) => {
  const { open, animate } = useSidebar();
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center justify-start gap-3 group/sidebar py-2.5 px-3 rounded-xl transition-all duration-200 w-full text-left relative overflow-hidden",
        isActive
          ? "bg-blue-600/10 dark:bg-blue-600/15 text-blue-700 dark:text-blue-300 font-semibold border border-blue-500/25 dark:border-blue-500/30 shadow-[0_0_20px_rgba(0,153,255,0.12)] dark:shadow-[0_0_20px_rgba(0,153,255,0.2)]"
          : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-900/[0.04] dark:hover:bg-white/[0.04]",
        className
      )}
      {...props}
    >
      {isActive && (
        <motion.div
          layoutId="sidebarActiveIndicator"
          className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-gradient-to-b from-blue-500 to-blue-600 dark:from-blue-400 dark:to-blue-600 rounded-r-full shadow-[0_0_12px_rgba(0,153,255,0.8)]"
        />
      )}
      <div className={cn("flex-shrink-0 transition-colors", isActive ? "text-blue-600 dark:text-blue-400" : "text-slate-500 dark:text-slate-400 group-hover/sidebar:text-slate-900 dark:group-hover/sidebar:text-slate-200")}>
        {link.icon}
      </div>

      <motion.span
        animate={{
          display: animate ? (open ? "inline-block" : "none") : "inline-block",
          opacity: animate ? (open ? 1 : 0) : 1,
        }}
        className="text-sm whitespace-pre inline-block !p-0 !m-0 transition duration-150 truncate font-medium"
      >
        {link.label}
      </motion.span>

      {link.badge && open && (
        <span className="ml-auto text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 font-mono">
          {link.badge}
        </span>
      )}
    </button>
  );
};
