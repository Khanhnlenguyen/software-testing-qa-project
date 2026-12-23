using System.Globalization;
using Microsoft.VisualStudio.TestTools.UnitTesting;

namespace MethodLibrary.Tests;

/// <summary>Thư viện gốc: ca gắn mã lỗi phải còn tái hiện được lỗi.</summary>
[TestClass]
public class OriginalSpecificationTests : SpecificationTests
{
    protected override ILibrary Library { get; } = new OriginalLibrary();
    protected override bool HasDefect(TestCase test) => test.HasKnownDefect;
}

/// <summary>Bản sửa: mọi ca đều phải đúng đặc tả, kể cả ca từng gắn mã lỗi.</summary>
[TestClass]
public class CorrectedSpecificationTests : SpecificationTests
{
    protected override ILibrary Library { get; } = new FixedLibrary();
    protected override bool HasDefect(TestCase test) => false;
}

/// <summary>Kiểm thử hướng dữ liệu: mỗi hàm một tệp CSV cùng tên trong thư mục Data.</summary>
public abstract class SpecificationTests
{
    protected abstract ILibrary Library { get; }

    protected abstract bool HasDefect(TestCase test);

    private void Verify(TestCase test, Func<string> act) => Spec.Verify(test, HasDefect(test), act);

    private static string Number(double value) => value.ToString("0.##", CultureInfo.InvariantCulture);

    public static IEnumerable<object[]> PrimeCheckCases => TestCase.Load("PrimeCheck");
    public static IEnumerable<object[]> IsLeapYearCases => TestCase.Load("IsLeapYear");
    public static IEnumerable<object[]> BinToDecCases => TestCase.Load("BinToDec");
    public static IEnumerable<object[]> TriangleCases => TestCase.Load("Triangle");
    public static IEnumerable<object[]> SolveQuadraticCases => TestCase.Load("SolveQuadratic");
    public static IEnumerable<object[]> TinhTienDienCases => TestCase.Load("TinhTienDien");
    public static IEnumerable<object[]> SumCases => TestCase.Load("Sum");
    public static IEnumerable<object[]> HuyChuoiCases => TestCase.Load("HuyChuoi");
    public static IEnumerable<object[]> ThayTheCases => TestCase.Load("ThayThe");
    public static IEnumerable<object[]> LargestCases => TestCase.Load("Largest");
    public static IEnumerable<object[]> IsSymmetryCases => TestCase.Load("IsSymmetry");
    public static IEnumerable<object[]> QuickSortCases => TestCase.Load("QuickSort");
    public static IEnumerable<object[]> MaxCases => TestCase.Load("Max");

    [TestMethod, DynamicData(nameof(PrimeCheckCases), DynamicDataDisplayName = "DisplayName", DynamicDataDisplayNameDeclaringType = typeof(TestCase))]
    public void PrimeCheck(TestCase test) =>
        Verify(test, () => Library.PrimeCheck(test.Int(0)).ToString());

    [TestMethod, DynamicData(nameof(IsLeapYearCases), DynamicDataDisplayName = "DisplayName", DynamicDataDisplayNameDeclaringType = typeof(TestCase))]
    public void IsLeapYear(TestCase test) =>
        Verify(test, () => Library.IsLeapYear(test.Int(0)).ToString());

    [TestMethod, DynamicData(nameof(BinToDecCases), DynamicDataDisplayName = "DisplayName", DynamicDataDisplayNameDeclaringType = typeof(TestCase))]
    public void BinToDec(TestCase test) =>
        Verify(test, () => Library.BinToDec(test.Text(0)).ToString());

    [TestMethod, DynamicData(nameof(TriangleCases), DynamicDataDisplayName = "DisplayName", DynamicDataDisplayNameDeclaringType = typeof(TestCase))]
    public void Triangle(TestCase test) =>
        Verify(test, () => Library.Triangle(test.Int(0), test.Int(1), test.Int(2)));

    /// <summary>Kết quả gồm kết luận và hai nghiệm, nghiệm được xếp tăng dần.</summary>
    [TestMethod, DynamicData(nameof(SolveQuadraticCases), DynamicDataDisplayName = "DisplayName", DynamicDataDisplayNameDeclaringType = typeof(TestCase))]
    public void SolveQuadratic(TestCase test) =>
        Verify(test, () =>
        {
            var conclusion = Library.SolveQuadratic(test.Int(0), test.Int(1), test.Int(2), out var x1, out var x2);
            return float.IsNaN(x1) && float.IsNaN(x2)
                ? conclusion
                : $"{conclusion}: {Number(Math.Min(x1, x2))} và {Number(Math.Max(x1, x2))}";
        });

    [TestMethod, DynamicData(nameof(TinhTienDienCases), DynamicDataDisplayName = "DisplayName", DynamicDataDisplayNameDeclaringType = typeof(TestCase))]
    public void TinhTienDien(TestCase test) =>
        Verify(test, () => Number(Library.TinhTienDien(test.Int(0), test.Int(1))));

    [TestMethod, DynamicData(nameof(SumCases), DynamicDataDisplayName = "DisplayName", DynamicDataDisplayNameDeclaringType = typeof(TestCase))]
    public void Sum(TestCase test) =>
        Verify(test, () =>
        {
            var k = Library.Sum(test.Long(0), out var s);
            return $"k={k} s={s}";
        });

    [TestMethod, DynamicData(nameof(HuyChuoiCases), DynamicDataDisplayName = "DisplayName", DynamicDataDisplayNameDeclaringType = typeof(TestCase))]
    public void HuyChuoi(TestCase test) =>
        Verify(test, () => Library.HuyChuoi(test.Text(0), test.Int(1), test.Int(2)));

    [TestMethod, DynamicData(nameof(ThayTheCases), DynamicDataDisplayName = "DisplayName", DynamicDataDisplayNameDeclaringType = typeof(TestCase))]
    public void ThayThe(TestCase test) =>
        Verify(test, () => Library.ThayThe(test.Text(0), test.Text(1), test.Text(2)));

    [TestMethod, DynamicData(nameof(LargestCases), DynamicDataDisplayName = "DisplayName", DynamicDataDisplayNameDeclaringType = typeof(TestCase))]
    public void Largest(TestCase test) =>
        Verify(test, () => Library.Largest(test.Ints(0)).ToString());

    [TestMethod, DynamicData(nameof(IsSymmetryCases), DynamicDataDisplayName = "DisplayName", DynamicDataDisplayNameDeclaringType = typeof(TestCase))]
    public void IsSymmetry(TestCase test) =>
        Verify(test, () => Library.IsSymmetry(test.Ints(0), test.Ints(0).Length).ToString());

    [TestMethod, DynamicData(nameof(QuickSortCases), DynamicDataDisplayName = "DisplayName", DynamicDataDisplayNameDeclaringType = typeof(TestCase))]
    public void QuickSort(TestCase test) =>
        Verify(test, () =>
        {
            var list = test.Ints(0);
            Library.QuickSort(list, test.Int(1), test.Int(2));
            return list.Length == 0 ? "" : string.Join('|', list);
        });

    [TestMethod, DynamicData(nameof(MaxCases), DynamicDataDisplayName = "DisplayName", DynamicDataDisplayNameDeclaringType = typeof(TestCase))]
    public void Max(TestCase test) =>
        Verify(test, () => Library.Max(test.Int(0), test.Int(1), test.Int(2)).ToString());
}
