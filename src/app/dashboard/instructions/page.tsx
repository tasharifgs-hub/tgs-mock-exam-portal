
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { HelpCircle } from "lucide-react";

const instructionData = [
    {
        id: "main",
        title: "मुख निर्देश :- ( Main Instructions )",
        content: "यहां मुख्य निर्देशों के लिए अपना टेक्स्ट डालें। (Enter your text for main instructions here.)"
    },
    {
        id: "answer-booklet",
        title: "उत्तर पुस्तिका के लिए विशेष महत्वपूर्ण निर्देश :- ( Important Instructions For Answer Booklet )",
        content: "यहां उत्तर पुस्तिका के निर्देशों के लिए अपना टेक्स्ट डालें। (Enter your text for answer booklet instructions here.)"
    },
    {
        id: "omr-sheet",
        title: "OMR पत्रक के लिए विशेष महत्वपूर्ण निर्देश :- ( Important Instructions For OMR SHEET )",
        content: "यहां OMR शीट के निर्देशों के लिए अपना टेक्स्ट डालें। (Enter your text for OMR sheet instructions here.)"
    },
    {
        id: "attendance-sheet",
        title: "Attendance sheet (उपस्थिति पत्रक) के लिए विशेष महत्वपूर्ण निर्देश :-",
        content: "यहां उपस्थिति पत्रक के निर्देशों के लिए अपना टेक्स्ट डालें। (Enter your text for attendance sheet instructions here.)"
    },
    {
        id: "camera",
        title: "CAMERA के लिए विशेष महत्वपूर्ण निर्देश :-",
        content: "यहां कैमरा के निर्देशों के लिए अपना टेक्स्ट डालें। (Enter your text for camera instructions here.)"
    }
]

export default function InstructionsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-primary font-headline">
          Exam Instructions
        </h1>
        <p className="text-muted-foreground">
          Please read all instructions carefully before starting the exam.
        </p>
      </div>

      <Card>
        <CardHeader>
            <div className="flex items-center gap-4">
                <HelpCircle className="h-8 w-8 text-primary"/>
                <div>
                    <CardTitle>Instructions Categories</CardTitle>
                    <CardDescription>Click on each category to expand and view the details.</CardDescription>
                </div>
            </div>
        </CardHeader>
        <CardContent>
             <Accordion type="single" collapsible className="w-full">
                {instructionData.map((item) => (
                     <AccordionItem value={item.id} key={item.id}>
                        <AccordionTrigger className="text-left font-semibold">{item.title}</AccordionTrigger>
                        <AccordionContent className="text-base text-muted-foreground whitespace-pre-line">
                            {item.content}
                        </AccordionContent>
                    </AccordionItem>
                ))}
            </Accordion>
        </CardContent>
      </Card>
    </div>
  );
}
