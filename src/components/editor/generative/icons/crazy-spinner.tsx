import { LiquidLoader } from "@/components/ui/liquid-loader";

const CrazySpinner = () => {
    return (
        <span className="inline-flex items-center justify-center">
            <LiquidLoader variant="dot-field" size={16} className="text-violet-500" label="思考中" />
        </span>
    );
};

export default CrazySpinner;
